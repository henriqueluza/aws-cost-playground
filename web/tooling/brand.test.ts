// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PAGE_META } from './seo.ts';

const NAME = 'Cost Playground for AWS';
// `\s+` pega o nome quebrado em duas linhas; os identificadores usam hífen e não casam.
const OLD_NAME = /AWS\s+Cost\s+Playground/i;

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');
const filesIn = (dir: string) =>
  readdirSync(resolve(process.cwd(), dir), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name));

describe('nome do produto', () => {
  it('index.html usa o nome novo no título, no Open Graph e no Twitter', () => {
    const html = read('index.html').replace(/\s+/g, ' ');
    expect(html).toContain(`<title>${NAME}: `);
    expect(html).toContain(`property="og:site_name" content="${NAME}"`);
    expect(html).toContain(`property="og:title" content="${NAME}: `);
    expect(html).toContain(`name="twitter:title" content="${NAME}: `);
  });

  it('as rotas públicas usam o nome novo no título e na descrição', () => {
    for (const { title, description } of Object.values(PAGE_META)) {
      expect(title).toContain(NAME);
      expect(description).toContain(NAME);
    }
  });

  it('o nome antigo não sobra em nada que chega ao usuário nem nos documentos do produto', () => {
    const files = [
      'index.html',
      'tooling/seo.ts',
      '../README.md',
      '../PRODUCT.md',
      '../DESIGN.md',
      ...filesIn('public'),
      ...filesIn('src'),
    ];
    expect(files.filter((file) => OLD_NAME.test(read(file)))).toEqual([]);
  });
});
