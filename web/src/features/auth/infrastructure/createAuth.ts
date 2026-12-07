import type { RuntimeConfig } from '../../../shared/config';
import type { AuthService } from '../application/ports';
import { createBrowserAuth } from './browserAuth';

/**
 * Escolhe o serviço de sessão. Em desenvolvimento, a sessão simulada: o `import()` fica dentro do
 * `if` para ela não entrar no bundle de produção, como o fake da API. Em produção, o Cognito.
 */
export async function createAuth(config: RuntimeConfig, location: Location): Promise<AuthService> {
  if (import.meta.env.DEV) {
    const { createDevAuth } = await import('./devAuth');
    return createDevAuth(config, location);
  }
  return createBrowserAuth(config, location);
}
