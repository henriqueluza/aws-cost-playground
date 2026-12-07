import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { fakeAuth } from '../../../test/authFixtures';
import { expectNoAxeViolations } from '../../../test/axe';
import { AuthError } from '../model/authError';
import { AuthActions, SignInButton } from './AuthActions';
import { AuthProvider } from './AuthProvider';

const OPEN = { signUpAvailable: true };
const USER = { status: 'authenticated', user: { sub: 'u1', email: 'pessoa@example.com' } } as const;

function mount(auth: ReturnType<typeof fakeAuth>, ui = <AuthActions />, path = '/?x=1') {
  const router = createMemoryRouter(
    [
      { path: '/', element: ui },
      { path: '/conta', element: <h1>Conta</h1> },
    ],
    { initialEntries: [path] },
  );
  return render(
    <AuthProvider service={auth.service}>
      <RouterProvider router={router} />
    </AuthProvider>,
  );
}

describe('AuthActions', () => {
  it('anônimo: Entrar guarda o design e leva ao login voltando à mesma página', async () => {
    const auth = fakeAuth();
    const order: string[] = [];
    const keep = vi.fn(() => order.push('guarda'));
    auth.service.signIn.mockImplementation(() => {
      order.push('login');
      return Promise.resolve();
    });
    const { container } = mount(auth, <AuthActions beforeSignIn={keep} />);
    await expectNoAxeViolations(container);
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(order).toEqual(['guarda', 'login']);
    expect(auth.service.signIn).toHaveBeenCalledWith({ screen: 'sign-in', returnTo: '/?x=1' });
  });

  it('cadastro fechado: só Entrar, sem Criar conta nem link de cadastro', async () => {
    const auth = fakeAuth();
    const { container } = mount(auth);
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Criar conta' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(container.querySelector('a')).toBeNull();
    expect(container).not.toHaveTextContent(/criar conta|cadastr/i);
    await expectNoAxeViolations(container);
  });

  it('cadastro aberto: Criar conta pede a tela de cadastro', async () => {
    const auth = fakeAuth(undefined, OPEN);
    mount(auth);
    await userEvent.click(screen.getByRole('button', { name: 'Criar conta' }));
    expect(auth.service.signIn).toHaveBeenCalledWith({ screen: 'sign-up', returnTo: '/?x=1' });
  });

  it('mostra o progresso e ignora o segundo clique enquanto abre o login', async () => {
    const auth = fakeAuth(undefined, OPEN);
    auth.service.signIn.mockReturnValue(new Promise(() => {}));
    mount(auth);
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    const busy = screen.getByRole('button', { name: 'Abrindo…' });
    expect(busy).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText('Abrindo o login…')).toHaveAttribute('role', 'status');
    await expectNoAxeViolations(document.body);
    await userEvent.click(busy);
    await userEvent.click(screen.getByRole('button', { name: 'Criar conta' }));
    expect(auth.service.signIn).toHaveBeenCalledTimes(1);
  });

  it('falha ao abrir o login: diálogo com texto próprio e tentar de novo', async () => {
    const auth = fakeAuth(undefined, OPEN);
    auth.service.signIn.mockRejectedValueOnce(new AuthError('network'));
    mount(auth);
    await userEvent.click(screen.getByRole('button', { name: 'Criar conta' }));
    const dialog = await screen.findByRole('dialog', { name: 'Não foi possível abrir o login' });
    expect(dialog).toHaveTextContent('Verifique a conexão');
    await expectNoAxeViolations(document.body);
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled();
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(auth.service.signIn).toHaveBeenLastCalledWith({ screen: 'sign-up', returnTo: '/?x=1' });
    expect(auth.service.signIn).toHaveBeenCalledTimes(2);
  });

  it('com sessão: o e-mail é o gatilho do menu, sem Entrar nem Sair soltos', async () => {
    const auth = fakeAuth(USER);
    const { container } = mount(auth);
    await expectNoAxeViolations(container);
    expect(screen.queryByRole('button', { name: 'Entrar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Sair' })).not.toBeInTheDocument();
    const trigger = screen.getByRole('button', { name: 'Conta de pessoa@example.com' });
    expect(trigger).toHaveTextContent('pessoa@example.com');
    expect(trigger).toHaveAttribute('title', 'Conta de pessoa@example.com');
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    await userEvent.click(trigger);
    const items = screen.getAllByRole('menuitem').map((item) => item.textContent);
    expect(items).toEqual(['Conta', 'Sair']);
    await expectNoAxeViolations(container);
  });

  it('Conta navega pelo roteador, sem recarregar a página', async () => {
    const auth = fakeAuth(USER);
    mount(auth);
    const marker = document.createElement('div');
    document.body.append(marker); // sobrevive a uma navegação do roteador, não a um reload
    await userEvent.click(screen.getByRole('button', { name: 'Conta de pessoa@example.com' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Conta' }));
    expect(await screen.findByRole('heading', { name: 'Conta' })).toBeInTheDocument();
    expect(marker.isConnected).toBe(true);
    marker.remove();
  });

  it('Sair encerra a sessão uma vez, mesmo com o segundo clique', async () => {
    const auth = fakeAuth(USER);
    mount(auth);
    await userEvent.click(screen.getByRole('button', { name: 'Conta de pessoa@example.com' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Sair' }));
    const busy = screen.getByRole('button', { name: /^Conta de/ });
    expect(busy).toHaveTextContent('Saindo…');
    expect(screen.getByText('Saindo da conta…')).toHaveAttribute('role', 'status');
    await userEvent.click(busy);
    await userEvent.click(screen.getByRole('menuitem', { name: 'Sair' }));
    expect(auth.service.signOut).toHaveBeenCalledTimes(1);
  });

  it('o menu abre e fecha por teclado e devolve o foco ao gatilho', async () => {
    mount(fakeAuth(USER));
    const trigger = screen.getByRole('button', { name: 'Conta de pessoa@example.com' });
    trigger.focus();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('menuitem', { name: 'Conta' })).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Sair' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(trigger).toHaveFocus();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('só sub e e-mail do snapshot chegam à UI: nenhum token, nem como atributo', async () => {
    const leaky = {
      status: 'authenticated',
      user: { sub: 'sub-secreto-123', email: 'pessoa@example.com' },
      accessToken: 'access-token-vazado',
      refreshToken: 'refresh-token-vazado',
    } as unknown as typeof USER;
    mount(fakeAuth(leaky));
    await userEvent.click(screen.getByRole('button', { name: 'Conta de pessoa@example.com' }));
    const html = document.body.innerHTML;
    for (const secret of ['token-vazado', 'sub-secreto-123']) expect(html).not.toContain(secret);
  });

  it('e-mail longo corta só no CSS: o valor completo fica no DOM e no nome acessível', () => {
    const long = `${'a'.repeat(60)}@example.com`;
    mount(fakeAuth({ status: 'authenticated', user: { sub: 'u1', email: long } }));
    const trigger = screen.getByRole('button', { name: `Conta de ${long}` });
    expect(trigger).toHaveTextContent(long);
  });

  it('voltar do login pelo botão do navegador (página do cache) destrava os botões', async () => {
    const auth = fakeAuth();
    auth.service.signIn.mockReturnValue(new Promise(() => {}));
    mount(auth);
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(screen.getByRole('button', { name: 'Abrindo…' })).toBeInTheDocument();
    act(() => {
      window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    });
    expect(screen.getByRole('button', { name: 'Entrar' })).toHaveAttribute(
      'aria-disabled',
      'false',
    );
  });

  it('se Sair falhar, o gatilho volta ao e-mail e Sair pode ser tentado de novo', async () => {
    const auth = fakeAuth(USER);
    auth.service.signOut.mockRejectedValueOnce(new Error('x'));
    mount(auth);
    await userEvent.click(screen.getByRole('button', { name: 'Conta de pessoa@example.com' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Sair' }));
    expect(await screen.findByText('pessoa@example.com')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Conta de pessoa@example.com' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Sair' }));
    expect(auth.service.signOut).toHaveBeenCalledTimes(2);
  });

  it('sem e-mail verificado, o rótulo é só "Conta"', () => {
    mount(fakeAuth({ status: 'authenticated', user: { sub: 'u1', email: null } }));
    expect(screen.getByRole('button', { name: 'Conta' })).toHaveTextContent('Conta');
  });

  it('a sessão que aparece troca Entrar pelo menu da conta', async () => {
    const auth = fakeAuth();
    mount(auth);
    await act(async () => auth.set(USER));
    expect(screen.queryByRole('button', { name: 'Entrar' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Conta de pessoa@example.com' })).toBeInTheDocument();
  });
});

describe('SignInButton', () => {
  it('é o Entrar que outras features recebem', async () => {
    const auth = fakeAuth();
    const keep = vi.fn();
    mount(auth, <SignInButton beforeSignIn={keep} />);
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(keep).toHaveBeenCalledOnce();
    expect(auth.service.signIn).toHaveBeenCalledWith({ screen: 'sign-in', returnTo: '/?x=1' });
  });
});
