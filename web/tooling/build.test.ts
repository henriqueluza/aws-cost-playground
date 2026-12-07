// @vitest-environment node
import { createHash } from 'node:crypto';
import { build, type Rollup } from 'vite';
import { describe, expect, it } from 'vitest';
import origin from '../src/features/editor/ui/serviceIcons/origin.json';

const isOutput = (r: unknown): r is Rollup.RollupOutput =>
  !!r && !Array.isArray(r) && 'output' in (r as object);

describe('vite build', () => {
  it('emite os 10 woff2 e as licenças OFL, sem URI data:', async () => {
    const result = await build({ logLevel: 'silent', build: { write: false } });
    if (!isOutput(result)) throw new Error('saída inesperada do build');
    const names = result.output.map((o) => o.fileName);
    expect(names.filter((n) => /^assets\/ibm-plex-.*\.woff2$/.test(n))).toHaveLength(10);
    expect(names).toContain('fonts/OFL-ibm-plex-sans.txt');
    expect(names).toContain('fonts/OFL-ibm-plex-mono.txt');
    const licence = result.output.find((o) => o.fileName === 'fonts/OFL-ibm-plex-sans.txt');
    expect(licence && 'source' in licence && String(licence.source)).toMatch(
      /IBM Corp[\s\S]*SIL OPEN FONT LICENSE Version 1\.1/,
    );
  }, 60_000);

  it('serve os 20 ícones da AWS como arquivo, byte a byte, com o aviso junto', async () => {
    const result = await build({ logLevel: 'silent', build: { write: false } });
    if (!isOutput(result)) throw new Error('saída inesperada do build');
    const assets = new Map(
      result.output.flatMap((o) => (o.type === 'asset' ? [[o.fileName, o.source] as const] : [])),
    );
    const hashes = [...assets]
      .filter(([name]) => /^assets\/.*\.svg$/.test(name))
      .map(([, source]) => createHash('sha256').update(source).digest('hex'));
    expect(hashes).toEqual(
      expect.arrayContaining(Object.values(origin.files).map((f) => f.sha256)),
    );

    const notice = [...assets].find(([n]) => /^assets\/AWS-ICONS-NOTICE-[\w-]+\.txt$/.test(n))?.[1];
    expect(String(notice)).toContain(origin.sha256);
    expect(String(notice)).toContain('to create architecture diagrams');
    expect(String(notice)).toContain('não é afiliado');
    for (const file of Object.keys(origin.files)) expect(String(notice)).toContain(file);
  }, 60_000);
});
