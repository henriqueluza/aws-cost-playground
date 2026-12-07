// @vitest-environment node
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import contract from '../../../../../../contracts/blocks.json';
import origin from './origin.json';
import { SERVICE_ICONS } from './serviceIcons';

const files = readdirSync(new URL('.', import.meta.url)).filter((f) => f.endsWith('.svg'));
const read = (file: string) => readFileSync(new URL(file, import.meta.url));
const types = contract.blocks.map((block) => block.type).sort();
const fileOf = (type: string) => `${type.replace('aws.', '')}.svg`;

/** Conteúdo ativo ou externo que um SVG não pode trazer. `xmlns` é nome, não referência. */
const FORBIDDEN: Record<string, RegExp> = {
  script: /<script/i,
  'atributo on*=': /\son[a-z]+\s*=/i,
  foreignObject: /<foreignObject/i,
  href: /href\s*=/i,
  'url() fora do documento': /url\((?!\s*['"]?#)/i,
  '@import': /@import/i,
  'DTD ou entidade': /<!(DOCTYPE|ENTITY)/i,
  'folha de estilo externa': /<\?xml-stylesheet/i,
  'data:': /data:/i,
};

describe('ícones oficiais da AWS', () => {
  it('há um ícone para cada tipo do contrato, e nenhum sobrando', () => {
    expect(types).toHaveLength(20);
    expect(Object.keys(SERVICE_ICONS).sort()).toEqual(types);
    expect(files.sort()).toEqual(types.map(fileOf).sort());
    expect(Object.keys(origin.files).sort()).toEqual(files);
  });

  it.each(types)('o ícone de %s é o arquivo do próprio tipo', (type) => {
    expect(SERVICE_ICONS[type as keyof typeof SERVICE_ICONS]).toContain(fileOf(type));
  });

  it.each(Object.entries(origin.files))('%s é o arquivo do pacote, sem alteração', (file, from) => {
    expect(createHash('sha256').update(read(file)).digest('hex')).toBe(from.sha256);
  });

  it('registra a versão e as datas do pacote', () => {
    expect(origin.package).toBe('Icon-package_07312026');
    expect(origin.releaseDate).toBe('2026-07-31');
    expect(origin.downloadedAt).toBe('2026-12-07');
  });

  it('url() só passa quando aponta para dentro do próprio SVG', () => {
    const external = (css: string) => FORBIDDEN['url() fora do documento']?.test(css);
    for (const ok of ['url(#a)', "url('#a')", 'url( "#a")']) expect(external(ok)).toBe(false);
    for (const no of ['url(a.svg)', "url('//x')", 'url( x)']) expect(external(no)).toBe(true);
  });

  it('o hash do pacote é o registrado no handoff #450', () => {
    const handoff = new URL('../../../../../../docs/handoff/450.md', import.meta.url);
    const recorded = readFileSync(handoff, 'utf8');
    expect(recorded).toContain(origin.package);
    expect(recorded).toContain(origin.sha256);
  });

  it.each(files)('%s não traz conteúdo ativo nem referência externa', (file) => {
    const svg = read(file).toString('utf8');
    const found = Object.keys(FORBIDDEN).filter((name) => FORBIDDEN[name]?.test(svg));
    expect(found).toEqual([]);
  });
});
