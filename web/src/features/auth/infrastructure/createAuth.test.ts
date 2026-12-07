import { afterEach, describe, expect, it, vi } from 'vitest';
import { validConfig } from '../../../test/fixtures';
import { createAuth } from './createAuth';
import { DEV_USER } from './devAuth';

const ORIGIN = 'http://localhost:5173';
const FORGED = `${ORIGIN}/auth/callback?state=${'a'.repeat(43)}`;

async function start() {
  const assign = vi.fn<(url: string) => void>();
  const auth = await createAuth(validConfig, { origin: ORIGIN, assign } as unknown as Location);
  return { auth, assign, opened: () => String(assign.mock.lastCall?.[0]) };
}

describe('createAuth', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
  });

  it('em desenvolvimento, Entrar abre a sessão do usuário fixo e Sair a encerra, sem rede', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const { auth, assign, opened } = await start();
    await auth.signIn({ returnTo: '/designs' });
    expect(opened().startsWith(`${ORIGIN}/auth/callback?state=`)).toBe(true);
    await expect(auth.completeSignIn(opened())).resolves.toBe('/designs');
    expect(auth.getSnapshot()).toEqual({ status: 'authenticated', user: DEV_USER });
    // O token simulado não tem formato de JWT: nenhum authorizer real o aceita.
    expect(await auth.getAccessToken()).not.toContain('.');
    await auth.signOut();
    expect(auth.getSnapshot()).toEqual({ status: 'anonymous' });
    expect(assign).toHaveBeenLastCalledWith(`${ORIGIN}/`);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(localStorage).toHaveLength(0);
  });

  it('em desenvolvimento, o retorno com `state` desconhecido ou já gasto não abre sessão', async () => {
    const { auth, opened } = await start();
    await auth.signIn();
    await expect(auth.completeSignIn(FORGED)).rejects.toMatchObject({ kind: 'state-mismatch' });
    // Uso único: a tentativa foi apagada pela chamada anterior, mesmo com o `state` certo agora.
    await expect(auth.completeSignIn(opened())).rejects.toMatchObject({ kind: 'state-mismatch' });
    expect(auth.getSnapshot()).toEqual({ status: 'anonymous' });
  });
});
