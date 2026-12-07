// @vitest-environment node
import { build, type Rollup } from 'vite';
import { expect, it } from 'vitest';

const isOutput = (r: unknown): r is Rollup.RollupOutput =>
  !!r && !Array.isArray(r) && 'output' in (r as object);

/** Ids de módulo de um chunk e de tudo o que ele importa de forma estática. */
function staticModules(chunks: Map<string, Rollup.OutputChunk>, entry: Rollup.OutputChunk) {
  const seen = new Set<string>();
  const ids: string[] = [];
  const visit = (chunk: Rollup.OutputChunk) => {
    if (seen.has(chunk.fileName)) return;
    seen.add(chunk.fileName);
    ids.push(...Object.keys(chunk.modules));
    for (const file of chunk.imports) {
      const next = chunks.get(file);
      if (next) visit(next);
    }
  };
  visit(entry);
  return ids;
}

it('o chunk de entrada e o que ele importa de forma estática não trazem React Flow nem o editor', async () => {
  const result = await build({ logLevel: 'silent', build: { write: false } });
  if (!isOutput(result)) throw new Error('saída inesperada do build');
  const chunks = new Map(
    result.output.flatMap((o) => (o.type === 'chunk' ? [[o.fileName, o] as const] : [])),
  );
  const entry = [...chunks.values()].find((chunk) => chunk.isEntry);
  if (!entry) throw new Error('chunk de entrada não encontrado');

  const ids = staticModules(chunks, entry);
  expect(ids.length).toBeGreaterThan(0);
  expect(ids.filter((id) => /@xyflow|reactflow/.test(id))).toEqual([]);
  expect(
    ids.filter((id) => /\/src\/features\/(editor|designs|compare|account)\//.test(id)),
  ).toEqual([]);

  // e o editor existe como chunk à parte, para a conferência não passar por vazio
  const lazy = [...chunks.values()].filter((chunk) => !chunk.isEntry);
  expect(lazy.some((chunk) => Object.keys(chunk.modules).some((id) => /@xyflow/.test(id)))).toBe(
    true,
  );
}, 60_000);
