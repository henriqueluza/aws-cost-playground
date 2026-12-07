import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { ApiProvider } from '../../../shared/lib/api/ApiProvider';
import { createInMemoryApi } from '../../../shared/lib/api/inMemoryApi';
import { ApiError, type Api, type ApiErrorKind } from '../../../shared/lib/api';

export const newApi = (): Api =>
  createInMemoryApi({
    maxDesigns: 2,
    maxDocBytes: 100_000,
    userDailyLimit: 5,
    globalDailyLimit: 5,
  });

/** Api cujas chamadas de `designs` falham com `kind` (para os estados de erro). */
export const failingApi = (kind: ApiErrorKind, base = newApi()): Api => {
  const boom = () => Promise.reject(new ApiError({ kind } as never));
  return {
    ...base,
    designs: { ...base.designs, list: boom, get: boom, create: boom, update: boom },
  };
};

/** Monta `ui` em `/`, uma página marcada em `/designs` e o editor em `/playground`, com a API dada. */
export function renderWithApp(api: Api, ui: ReactNode, other: ReactNode = <p>Outra página</p>) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter(
    [
      { path: '/', element: ui },
      { path: '/playground', element: <p>Editor</p> },
      { path: '/designs', element: other },
      { path: '/comparar', element: <p>Comparar</p> },
    ],
    { initialEntries: ['/'] },
  );
  const view = render(
    <QueryClientProvider client={client}>
      <ApiProvider api={api}>
        <RouterProvider router={router} />
      </ApiProvider>
    </QueryClientProvider>,
  );
  return { ...view, router, client };
}
