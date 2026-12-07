import type { RouteObject } from 'react-router';
import { AuthActions, AuthCallbackPage, RequireAuth } from '../features/auth';
import { LandingPage } from '../features/landing';
import { PrivacyPage, TermsPage } from '../features/legal';
import { RouteFallback } from './RouteFallback';
import { EDITOR_PATH } from '../shared/lib/routes';

// As telas que dependem do editor chegam sob demanda: o chunk de entrada não baixa o React Flow.
const onDemand = (lazy: NonNullable<RouteObject['lazy']>) => ({
  lazy,
  hydrateFallbackElement: <RouteFallback />,
});

const loadEditor = async () => ({ Component: (await import('./EditorRoute')).EditorRoute });

export const routes: RouteObject[] = [
  { path: '/', element: <LandingPage account={<AuthActions />} /> },
  { path: EDITOR_PATH, ...onDemand(loadEditor) },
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
