// @vitest-environment node
import { build, type Rollup } from 'vite';
import { afterEach, describe, expect, it, vi } from 'vitest';

type Chunk = Extract<Rollup.RollupOutput['output'][number], { type: 'chunk' }>;

/** Trecho do fake (`sequentialIds`) que sobrevive à minificação; o nome do módulo cobre o resto. */
const FAKE_CODE = /padStart\(26,\s*["'`]0["'`]\)/;
/** Literais do login simulado (#461): usuário fixo e token sem valor. Strings não são minificadas. */
const DEV_AUTH_CODE = /dev@localhost\.test|dev-local-user|sessao-simulada-sem-valor/;

async function fakeInBundle(nodeEnv: 'production' | 'development') {
  // O `import.meta.env.DEV` do build segue o NODE_ENV; o Vitest roda com `test`.
  vi.stubEnv('NODE_ENV', nodeEnv);
  const result = await build({ logLevel: 'silent', build: { write: false } });
  if (Array.isArray(result) || !('output' in result)) throw new Error('saída inesperada do build');
  const chunks = result.output.filter((o): o is Chunk => o.type === 'chunk');
  const hasModule = (name: RegExp) => chunks.some((c) => c.moduleIds.some((id) => name.test(id)));
  return {
    devAuthByName: chunks.some((c) => /devAuth/.test(c.fileName)) || hasModule(/devAuth/),
    devAuthByCode: chunks.some((c) => DEV_AUTH_CODE.test(c.code)),
    cognito: hasModule(/features\/auth\/infrastructure\/cognitoProvider\.ts$/),
    byName: chunks.some(
      (c) => /inMemoryApi/.test(c.fileName) || c.moduleIds.some((id) => /inMemoryApi/.test(id)),
    ),
    byCode: chunks.some((c) => FAKE_CODE.test(c.code)),
    http: chunks.some((c) => c.moduleIds.some((id) => /shared\/lib\/http\/httpApi\.ts$/.test(id))),
  };
}

describe('fakes de desenvolvimento (API e login simulado) no bundle', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('o build de produção não leva o fake da API nem o login simulado, só HTTP e Cognito', async () => {
    const leaked = { byName: false, byCode: false, devAuthByName: false, devAuthByCode: false };
    expect(await fakeInBundle('production')).toEqual({ ...leaked, http: true, cognito: true });
  }, 60_000);

  it('controle: o build de desenvolvimento leva os dois, e a checagem os encontra', async () => {
    const found = { byName: true, byCode: true, devAuthByName: true, devAuthByCode: true };
    expect(await fakeInBundle('development')).toMatchObject(found);
  }, 60_000);
});
