import type { RouteObject } from 'react-router';
import { AccountPage } from '../features/account';
import { AuthActions, AuthCallbackPage, RequireAuth, SignInButton } from '../features/auth';
import { CompareLink, ComparePage } from '../features/compare';
import { DesignIdentity, DesignsPage, SaveControls } from '../features/designs';
import { EditorPage, keepDesignForLogin } from '../features/editor';
import { ThemeToggle } from '../shared/ui';
import { WorkloadPanel } from '../features/workload';
import { PrivacyPage, TermsPage } from '../features/legal';
import { EDITOR_PATH } from '../shared/lib/routes';

/** O app compõe a barra do editor: nome e salvar (designs) e a conta (auth); o editor não conhece nenhum dos dois. */
function EditorRoute() {
  return (
    <EditorPage
      identity={<DesignIdentity />}
      actions={
        <>
          <CompareLink />
          <SaveControls signInAction={<SignInButton beforeSignIn={keepDesignForLogin} />} />
          <AuthActions beforeSignIn={keepDesignForLogin} />
          <ThemeToggle />
        </>
      }
      workload={<WorkloadPanel />}
    />
  );
}

export const routes: RouteObject[] = [
  // O `/` ainda serve o editor; vira a landing numa próxima fatia.
  { path: '/', Component: EditorRoute },
  { path: EDITOR_PATH, Component: EditorRoute },
  {
    path: '/designs',
    element: (
      <RequireAuth>
        <DesignsPage />
      </RequireAuth>
    ),
  },
  { path: '/comparar', Component: ComparePage },
  {
    path: '/conta',
    element: (
      <RequireAuth>
        <AccountPage />
      </RequireAuth>
    ),
  },
  { path: '/privacidade', Component: PrivacyPage },
  { path: '/termos', Component: TermsPage },
  { path: '/auth/callback', Component: AuthCallbackPage },
];
