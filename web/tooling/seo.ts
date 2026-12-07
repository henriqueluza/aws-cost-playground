import type { HtmlTagDescriptor, Plugin } from 'vite';

export interface PageMeta {
  readonly title: string;
  readonly description: string;
}

/**
 * Título e descrição das rotas públicas além da inicial (`/` usa os do `index.html`). Fonte
 * única: o sitemap sai daqui e `public/seo.js` aplica esses valores no carregamento da página.
 */
export const PAGE_META: Readonly<Record<string, PageMeta>> = {
  '/playground': {
    title: 'Playground: monte e estime sua arquitetura AWS | Cost Playground for AWS',
    description:
      'Editor do Cost Playground for AWS: monte um diagrama com serviços da AWS, ajuste o uso de cada bloco e veja a estimativa de custo mensal, sem precisar de conta.',
  },
  '/privacidade': {
    title: 'Política de privacidade | Cost Playground for AWS',
    description:
      'Política de privacidade do Cost Playground for AWS: quais dados pessoais são tratados, com que finalidade, por quanto tempo e como exercer seus direitos pela LGPD.',
  },
  '/termos': {
    title: 'Termos de uso | Cost Playground for AWS',
    description:
      'Termos de uso do Cost Playground for AWS: condições para usar o serviço, limites das estimativas de custo e responsabilidades de cada parte.',
  },
};

/**
 * Únicas rotas indexáveis: entram no sitemap e ganham canonical e `og:url` (com `VITE_SITE_URL`).
 * Qualquer outra (`/designs`, `/conta`, `/auth/callback`, `/comparar`, caminho inexistente) leva
 * `noindex`: o CloudFront devolve o `index.html` com 200 para todo caminho.
 */
export const PUBLIC_ROUTES: readonly string[] = ['/', ...Object.keys(PAGE_META)];

/** Imagem de compartilhamento (1200x630), servida pelo próprio site: `public/og.png`. */
export const OG_IMAGE = {
  path: '/og.png',
  width: 1200,
  height: 630,
  alt: 'Cost Playground for AWS: cada bloco com o custo estimado',
} as const;

/** Id do bloco JSON (não executável, fora do alcance da CSP) que `public/seo.js` lê. */
export const ROUTES_ELEMENT_ID = 'seo-routes';

/**
 * Origem do site (`VITE_SITE_URL`): https, sem caminho, consulta ou fragmento. Vazia = sem URL
 * absoluta (desenvolvimento e CI). Devolve a origem normalizada, sem barra final.
 */
export function parseSiteUrl(raw: string | undefined): string | null {
  const value = raw?.trim();
  if (!value) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`VITE_SITE_URL inválida: esperado uma origem https, como https://exemplo.com`);
  }
  if (url.protocol !== 'https:' || url.pathname !== '/' || url.search || url.hash || url.username) {
    throw new Error('VITE_SITE_URL inválida: use só a origem https, sem caminho nem credenciais');
  }
  return url.origin;
}

const XML_ESCAPES: Readonly<Record<string, string>> = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };
const escapeXml = (text: string): string => text.replace(/[&<>]/g, (c) => XML_ESCAPES[c] ?? c);

export const robotsTxt = (origin: string | null): string =>
  ['User-agent: *', 'Allow: /', ...(origin ? ['', `Sitemap: ${origin}/sitemap.xml`] : []), ''].join(
    '\n',
  );

export const sitemapXml = (origin: string | null): string => {
  const urls = origin
    ? PUBLIC_ROUTES.map((path) => `  <url><loc>${escapeXml(origin + path)}</loc></url>\n`).join('')
    : '';
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}</urlset>\n`;
};

/**
 * Tags do fim do `<head>`: o bloco JSON das rotas e, depois dele, `seo.js`, que roda ao ser lido.
 * A imagem OG vai no HTML (igual em toda rota). Canonical e `og:url` não vão no HTML: ele é o mesmo para toda rota da SPA, então `seo.js` os
 * cria só nas rotas públicas, com a origem do bloco, e põe `noindex` nas demais.
 */
export function seoTags(origin: string | null): HtmlTagDescriptor[] {
  const routes = { origin, public: PUBLIC_ROUTES, pages: PAGE_META };
  const meta = (attr: 'property' | 'name', key: string, content: string): HtmlTagDescriptor => ({
    tag: 'meta',
    attrs: { [attr]: key, content },
    injectTo: 'head',
  });
  // Crawlers de compartilhamento exigem URL absoluta e não rodam JS: a imagem é a mesma em toda
  // rota, então entra no HTML (só com origem; sem ela, nenhuma tag de imagem).
  const image = origin
    ? [
        meta('property', 'og:image', origin + OG_IMAGE.path),
        meta('property', 'og:image:width', String(OG_IMAGE.width)),
        meta('property', 'og:image:height', String(OG_IMAGE.height)),
        meta('property', 'og:image:alt', OG_IMAGE.alt),
        meta('name', 'twitter:image', origin + OG_IMAGE.path),
        meta('name', 'twitter:image:alt', OG_IMAGE.alt),
      ]
    : [];
  return [
    ...image,
    {
      tag: 'script',
      attrs: { type: 'application/json', id: ROUTES_ELEMENT_ID },
      // `<` escapado: nenhum valor fecha o </script> antes da hora.
      children: JSON.stringify(routes).replace(/</g, '\\u003c'),
      injectTo: 'head',
    },
    { tag: 'script', attrs: { src: '/seo.js' }, injectTo: 'head' },
  ];
}

/** Tags de SEO no `index.html`, mais `robots.txt` e `sitemap.xml` no `dist`. */
export function seo(origin: string | null): Plugin {
  return {
    name: 'seo',
    transformIndexHtml: () => seoTags(origin),
    generateBundle() {
      if (!origin) this.warn('VITE_SITE_URL ausente: sem canonical, og:url nem URLs no sitemap');
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robotsTxt(origin) });
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemapXml(origin) });
    },
  };
}
