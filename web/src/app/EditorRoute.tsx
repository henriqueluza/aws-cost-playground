import { AuthActions, SignInButton } from '../features/auth';
import { CompareLink } from '../features/compare';
import { DesignIdentity, SaveControls } from '../features/designs';
import { EditorPage, keepDesignForLogin } from '../features/editor';
import { WorkloadPanel } from '../features/workload';
import { ThemeToggle } from '../shared/ui';

/** O app compõe a barra do editor: nome e salvar (designs) e a conta (auth); o editor não conhece nenhum dos dois. */
export function EditorRoute() {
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
