import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { API, loginOrigin, useSiteConfig } from './support/siteConfig';
import { chooseFileItem } from './support/fileMenu';

/**
 * O site sob a CSP de produção (ameaça T4 do ADR; achado INF-1 de `docs/security/revisao.md`).
 * O CloudFront emite a política de `infra/modules/site/headers.tf`; o `vite preview` não emite
 * nenhuma, então este teste lê a política do próprio Terraform (sem cópia que possa divergir) e a
 * injeta no documento. Se o React Flow ou outra biblioteca injetar estilo ou script em tempo de
 * execução, o evento `securitypolicyviolation` aparece aqui antes do primeiro staging.
 */

const HEADERS_TF = new URL('../../infra/modules/site/headers.tf', import.meta.url);

/** Diretivas que não afetam o que o app pode carregar ou injetar, só o transporte. */
const TRANSPORT_ONLY = new Set(['upgrade-insecure-requests']);

/**
 * Monta a CSP a partir da lista `join("; ", [...])` de `headers.tf`. A interpolação de
 * `connect-src` (`var.connect_src_origins`) vira as origens da API e do login do teste, como em
 * produção. `upgrade-insecure-requests` sai porque o servidor local é `http`.
 */
export function productionCsp(terraform: string, connectOrigins: string[]): string {
  const list = /content_security_policy\s*=\s*join\("; ",\s*\[([\s\S]*?)\]\)/.exec(terraform)?.[1];
  if (list === undefined) throw new Error('lista da CSP não encontrada em headers.tf');
  const directives = [...list.matchAll(/^\s*"(.*)",/gm)].map((match) => {
    const text = match[1] ?? '';
    return text.startsWith('connect-src ')
      ? `connect-src 'self' ${connectOrigins.join(' ')}`
      : text;
  });
  return directives.filter((d) => !TRANSPORT_ONLY.has(d)).join('; ');
}

const csp = (siteUrl: string) =>
  productionCsp(readFileSync(HEADERS_TF, 'utf-8'), [API, loginOrigin(siteUrl)]);

test.setTimeout(60_000);
test.use({ viewport: { width: 1440, height: 900 } });
test.beforeEach(useSiteConfig);

test('a política lida de headers.tf é a de produção, sem afrouxar', ({ baseURL }) => {
  if (baseURL === undefined) throw new Error('baseURL não configurada');
  const policy = csp(baseURL).split('; ');
  expect(policy).toContain("default-src 'none'");
  expect(policy).toContain("script-src 'self'");
  expect(policy).toContain("style-src 'self'");
  expect(policy.join(' ')).not.toMatch(/unsafe-inline|unsafe-eval|\*/);
});

/** Serve o documento com a CSP e registra as violações que o navegador reporta. */
async function serveUnderCsp(page: Page, policy: string): Promise<string[]> {
  const violations: string[] = [];
  await page.exposeFunction('reportCspViolation', (text: string) => violations.push(text));
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (event) => {
      const report = window as unknown as { reportCspViolation: (text: string) => void };
      report.reportCspViolation(
        `${event.violatedDirective} bloqueou ${event.blockedURI || 'inline'} (${event.sample}) em ${event.sourceFile}:${event.lineNumber}`,
      );
    });
  });
  await page.route('**/*', async (route) => {
    if (route.request().resourceType() !== 'document') return route.fallback();
    const response = await route.fetch();
    await route.fulfill({
      response,
      headers: { ...response.headers(), 'content-security-policy': policy },
    });
  });
  return violations;
}

test('template, arrastar um nó, baixar o JSON e o main.tf, sem violação de CSP', async ({
  page,
  baseURL,
}, testInfo) => {
  if (baseURL === undefined) throw new Error('baseURL não configurada');
  const violations = await serveUnderCsp(page, csp(baseURL));
  const consoleErrors: string[] = [];
  page.on('console', (message) => {
    if (/content security policy/i.test(message.text())) consoleErrors.push(message.text());
  });

  await page.goto('/playground');
  const diagram = page.getByRole('application', { name: 'Diagrama da arquitetura' });
  const blocks = diagram.getByRole('group', { name: /por mês/ });
  await expect(blocks.first()).toBeVisible();

  await test.step('arrastar um nó muda a posição dele', async () => {
    const node = blocks.first();
    const before = await node.boundingBox();
    if (before === null) throw new Error('nó sem caixa');
    const x = before.x + before.width / 2;
    const y = before.y + before.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 60, y + 40, { steps: 8 });
    await page.mouse.up();
    await expect.poll(async () => (await node.boundingBox())?.x ?? before.x).not.toBe(before.x);
  });

  await test.step('baixar o JSON', async () => {
    const download = page.waitForEvent('download');
    await chooseFileItem(page, 'Baixar JSON');
    const file = await download;
    await file.saveAs(testInfo.outputPath('design.json'));
    expect(file.suggestedFilename()).toMatch(/\.json$/);
  });

  await test.step('baixar o main.tf', async () => {
    await page.getByRole('tab', { name: 'Exportar' }).click();
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Exportar Terraform' }).click();
    expect((await download).suggestedFilename()).toBe('main.tf');
  });

  expect(violations, 'eventos securitypolicyviolation').toEqual([]);
  expect(consoleErrors, 'erros de CSP no console').toEqual([]);
});

test('a landing em / carrega a captura sob a CSP e o CTA abre o editor', async ({
  page,
  baseURL,
}) => {
  if (baseURL === undefined) throw new Error('baseURL não configurada');
  const violations = await serveUnderCsp(page, csp(baseURL));

  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const capture = page.getByRole('img', { name: /^Captura do playground/ });
  await expect(capture).toBeVisible();
  await expect
    .poll(() => capture.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0))
    .toBe(true);

  await page.getByRole('main').getByRole('link', { name: 'Abrir o playground' }).click();
  await expect(page).toHaveURL('/playground');
  expect(violations, 'eventos securitypolicyviolation').toEqual([]);
});
