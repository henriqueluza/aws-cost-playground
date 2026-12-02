import { readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { blocksFileSchema, edgesFileSchema } from './blockContract';

// Caminho de arquivo, não `URL`: no jsdom o `URL` global é o do jsdom, que o `fs` recusa.
const examples = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../../../contracts/examples',
);
/** `JSON.parse` direto: import de JSON pelo Vite não preserva casos como `10**400`. */
const load = (file: 'blocks' | 'edges', kind: 'valid' | 'invalid') => {
  const dir = resolve(examples, file, kind);
  return readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map(
      (name) => [name, JSON.parse(readFileSync(resolve(dir, name), 'utf8')) as unknown] as const,
    );
};

describe.each([
  ['blocks', blocksFileSchema],
  ['edges', edgesFileSchema],
] as const)('exemplos compartilhados com a api (contracts/examples/%s)', (file, schema) => {
  describe.each([
    ['valid', true],
    ['invalid', false],
  ] as const)('%s', (kind, accepted) => {
    const cases = load(file, kind);

    it('tem ao menos um exemplo', () => {
      expect(cases.length).toBeGreaterThan(0);
    });

    it.each(cases)(`${accepted ? 'aceita' : 'recusa'} %s`, (_name, document) => {
      expect(schema.safeParse(document).success).toBe(accepted);
    });
  });
});
