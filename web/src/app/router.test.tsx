import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { ApiProvider } from '../shared/lib/api/ApiProvider';
import { createInMemoryApi } from '../shared/lib/api/inMemoryApi';
import { AuthProvider } from '../features/auth';
import { designStore } from '../features/editor';
import { adrExampleDesign } from '../test/designFixtures';
import { fakeAuth } from '../test/authFixtures';
import { routes } from './router';

const api = createInMemoryApi({
  maxDesigns: 10,
  maxDocBytes: 100_000,
  userDailyLimit: 5,
  globalDailyLimit: 30,
});

describe('routes', () => {
  it.each([
    ['/', 'Cada bloco AWS com o custo estimado'],
    ['/playground', 'Editor'],
    ['/designs', 'Meus designs'],
    ['/comparar', 'Comparar designs'],
    ['/conta', 'Conta'],
    ['/privacidade', 'Política de privacidade'],
    ['/termos', 'Termos de uso'],
    ['/auth/callback', 'Entrando'],
  ])('%s mostra o h1 "%s"', async (path, name) => {
    const auth = fakeAuth({ status: 'authenticated', user: { sub: 'u1', email: null } });
    render(
      <QueryClientProvider client={new QueryClient()}>
        <ApiProvider api={api}>
          <AuthProvider service={auth.service}>
            <RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />
          </AuthProvider>
        </ApiProvider>
      </QueryClientProvider>,
    );
    expect(await screen.findByRole('heading', { level: 1, name })).toBeInTheDocument();
  });

  it.each(['/playground', '/designs', '/comparar', '/conta'])(
    '%s anuncia "Carregando…" enquanto o chunk baixa',
    async (path) => {
      const auth = fakeAuth({ status: 'authenticated', user: { sub: 'u1', email: null } });
      render(
        <QueryClientProvider client={new QueryClient()}>
          <ApiProvider api={api}>
            <AuthProvider service={auth.service}>
              <RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />
            </AuthProvider>
          </ApiProvider>
        </QueryClientProvider>,
      );
      expect(screen.getByRole('status')).toHaveTextContent('Carregando…');
      await waitFor(() => expect(screen.queryByText('Carregando…')).not.toBeInTheDocument());
    },
  );

  it.each(['/designs', '/conta'])(
    '%s sem sessão leva ao login guardando o destino',
    async (path) => {
      const auth = fakeAuth();
      render(
        <QueryClientProvider client={new QueryClient()}>
          <AuthProvider service={auth.service}>
            <RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />
          </AuthProvider>
        </QueryClientProvider>,
      );
      await waitFor(() => expect(auth.service.signIn).toHaveBeenCalledWith({ returnTo: path }));
    },
  );

  it('o editor anônimo abre sem pedir login', async () => {
    const auth = fakeAuth();
    render(
      <QueryClientProvider client={new QueryClient()}>
        <ApiProvider api={api}>
          <AuthProvider service={auth.service}>
            <RouterProvider
              router={createMemoryRouter(routes, { initialEntries: ['/playground'] })}
            />
          </AuthProvider>
        </ApiProvider>
      </QueryClientProvider>,
    );
    expect(await screen.findByRole('heading', { level: 1, name: 'Editor' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Comparar' })).toHaveAttribute('href', '/comparar');
    expect(screen.getByRole('button', { name: /^Usar tema (claro|escuro)$/ })).toBeInTheDocument();
    expect(auth.service.signIn).not.toHaveBeenCalled();
    expect(auth.service.getAccessToken).not.toHaveBeenCalled();
  });

  it.each([
    ['anônimo com o cadastro fechado', { status: 'anonymous' } as const, false, ['Entrar']],
    [
      'anônimo com o cadastro aberto',
      { status: 'anonymous' } as const,
      true,
      ['Entrar', 'Criar conta'],
    ],
    [
      'com sessão',
      { status: 'authenticated', user: { sub: 'u1', email: null } } as const,
      true,
      ['Conta'],
    ],
  ])(
    'a barra do editor, %s, tem os botões da conta',
    async (_name, snapshot, signUpAvailable, names) => {
      const auth = fakeAuth(snapshot, { signUpAvailable });
      render(
        <QueryClientProvider client={new QueryClient()}>
          <ApiProvider api={api}>
            <AuthProvider service={auth.service}>
              <RouterProvider
                router={createMemoryRouter(routes, { initialEntries: ['/playground'] })}
              />
            </AuthProvider>
          </ApiProvider>
        </QueryClientProvider>,
      );
      await screen.findByRole('heading', { level: 1, name: 'Editor' });
      for (const name of names) expect(screen.getByRole('button', { name })).toBeInTheDocument();
      if (!names.includes('Criar conta')) {
        expect(screen.queryByRole('button', { name: 'Criar conta' })).not.toBeInTheDocument();
      }
      expect(screen.getByRole('button', { name: 'Salvar' })).toBeInTheDocument();
    },
  );

  it.each([
    ['anônimo', { status: 'anonymous' } as const],
    ['logado', { status: 'authenticated', user: { sub: 'u1', email: 'p@example.com' } } as const],
  ])('a barra do editor, %s, tem um único botão primário: Salvar', async (_name, snapshot) => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <ApiProvider api={api}>
          <AuthProvider service={fakeAuth(snapshot).service}>
            <RouterProvider
              router={createMemoryRouter(routes, { initialEntries: ['/playground'] })}
            />
          </AuthProvider>
        </ApiProvider>
      </QueryClientProvider>,
    );
    await screen.findByRole('button', { name: 'Arquivo' });
    const bar = within(screen.getByRole('banner')).getAllByRole('button');
    expect(bar.filter((b) => /primary/.test(b.className)).map((b) => b.textContent)).toEqual([
      'Salvar',
    ]);
  });

  it('Entrar, na barra, guarda o design em edição antes de ir ao login', async () => {
    const auth = fakeAuth();
    const draftAtSignIn: (string | null)[] = [];
    auth.service.signIn.mockImplementation(() => {
      draftAtSignIn.push(sessionStorage.getItem('aws-cost-playground:design-draft'));
      return Promise.resolve();
    });
    designStore.getState().loadDesign(adrExampleDesign);
    render(
      <QueryClientProvider client={new QueryClient()}>
        <ApiProvider api={api}>
          <AuthProvider service={auth.service}>
            <RouterProvider
              router={createMemoryRouter(routes, { initialEntries: ['/playground'] })}
            />
          </AuthProvider>
        </ApiProvider>
      </QueryClientProvider>,
    );
    await userEvent.click(await screen.findByRole('button', { name: 'Entrar' }));
    expect(draftAtSignIn).toHaveLength(1);
    expect(draftAtSignIn[0]).toContain('API REST com 3 milh');
    sessionStorage.clear();
    designStore
      .getState()
      .loadDesign({ ...adrExampleDesign, blocks: [], edges: [], workload: { description: '' } });
  });
});
