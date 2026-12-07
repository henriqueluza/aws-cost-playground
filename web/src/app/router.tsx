import type { RouteObject } from 'react-router';
import { AuthActions, AuthCallbackPage, RequireAuth } from '../features/auth';
import { LandingPage } from '../features/landing';
import { PrivacyPage, TermsPage } from '../features/legal';
import { EDITOR_PATH } from '../shared/lib/routes';

// As telas que dependem do editor chegam sob demanda: a landing não baixa o bundle dele.
const onDemand = (lazy: NonNullable<RouteObject['lazy']>) => ({
  lazy,
  hydrateFallbackElement: <p role="status">Carregando…</p>,
});

export const routes: RouteObject[] = [
  { path: '/', element: <LandingPage account={<AuthActions />} /> },
  {
    path: EDITOR_PATH,
    ...onDemand(async () => ({ Component: (await import('./EditorRoute')).EditorRoute })),
  },
  {
    path: '/designs',
    ...onDemand(async () => {
      const { DesignsPage } = await import('../features/designs');
      const element = (
        <RequireAuth>
          <DesignsPage />
        </RequireAuth>
      );
      return { Component: () => element };
    }),
  },
  {
    path: '/comparar',
    ...onDemand(async () => ({ Component: (await import('../features/compare')).ComparePage })),
  },
  {
    path: '/conta',
    ...onDemand(async () => {
      const { AccountPage } = await import('../features/account');
      const element = (
        <RequireAuth>
          <AccountPage />
        </RequireAuth>
      );
      return { Component: () => element };
    }),
  },
  { path: '/privacidade', Component: PrivacyPage },
  { path: '/termos', Component: TermsPage },
  { path: '/auth/callback', Component: AuthCallbackPage },
];
