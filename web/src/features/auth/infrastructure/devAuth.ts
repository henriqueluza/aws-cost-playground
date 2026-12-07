import type { RuntimeConfig } from '../../../shared/config';
import { createAuthService } from '../application/authService';
import type { AuthService, IdentityProvider } from '../application/ports';
import { AuthError } from '../model/authError';
import { createMemorySessionStore } from './memorySessionStore';
import { createSessionAttemptStore } from './sessionAttemptStore';
import { randomToken } from './webCrypto';

/** Usuário fixo da sessão simulada: não existe em nenhum user pool (`.test` é TLD reservado). */
export const DEV_USER = { sub: 'dev-local-user', email: 'dev@localhost.test' } as const;
/** Texto fixo, não é JWT nem credencial: a API real responde 401 e o fake da API não lê token. */
const DEV_ACCESS_TOKEN = 'sessao-simulada-sem-valor';

/**
 * Sessão simulada do `npm run dev`: o mesmo vaivém do login real (`/auth/callback` com `state` de
 * uso único guardado na aba), sem rede e sem senha. Qualquer tela pedida abre a mesma sessão, que
 * fica só em memória. Só é importado sob `import.meta.env.DEV` (`createAuth`): o build não o leva.
 */
export function createDevAuth(config: RuntimeConfig, location: Location): AuthService {
  const { origin } = location;
  const attempts = createSessionAttemptStore();
  const callback = (state: string) => `${origin}/auth/callback?state=${state}`;
  const provider: IdentityProvider = {
    async beginSignIn(_screen, returnTo) {
      // `verifier` e `nonce` só cumprem o formato da tentativa: não há troca de código aqui.
      const random = { state: randomToken(32), verifier: randomToken(32), nonce: randomToken(32) };
      const saved = attempts.save({ ...random, returnTo, createdAt: Date.now() });
      if (!saved) throw new AuthError('invalid-response');
      return callback(random.state);
    },
    async completeSignIn(callbackUrl) {
      const attempt = attempts.take();
      const known = attempt !== null && callbackUrl === callback(attempt.state);
      if (!known) throw new AuthError('state-mismatch');
      const expiresAt = Date.now() + 60 * 60_000;
      const tokens = { accessToken: DEV_ACCESS_TOKEN, refreshToken: null, expiresAt };
      return { session: { user: DEV_USER, ...tokens }, returnTo: attempt.returnTo };
    },
    refresh: () => Promise.reject(new AuthError('session-expired')),
    endSession: () => Promise.resolve(`${origin}/`),
  };
  return createAuthService({
    provider,
    store: createMemorySessionStore(),
    signUpAvailable: config.selfSignupEnabled,
    navigate(url) {
      if (new URL(url, origin).origin === origin) location.assign(url);
    },
  });
}
