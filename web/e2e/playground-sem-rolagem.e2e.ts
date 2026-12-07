import { expect, test, type Page } from '@playwright/test';
import { openPalette } from './support/palette';
import { useSiteConfig } from './support/siteConfig';

test.beforeEach(useSiteConfig);

const VIEWPORTS = [
  { width: 1896, height: 992 },
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
];

/** O documento tem a altura da janela: conteúdo só para leitor de tela não pode esticá-lo (#514). */
async function expectNoPageScroll(page: Page) {
  const m = await page.evaluate(() => ({
    scroll: document.documentElement.scrollHeight,
    inner: window.innerHeight,
  }));
  expect(m.scroll).toBe(m.inner);
}

for (const viewport of VIEWPORTS) {
  const name = `${viewport.width}x${viewport.height}`;

  test(`${name}: /playground não rola, com a paleta aberta e fechada`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/playground');
    await page.waitForSelector('.react-flow__node');
    const palette = await openPalette(page);
    await expectNoPageScroll(page);

    await palette.getByRole('button', { name: 'Recolher a paleta' }).click();
    await expect(page.getByRole('button', { name: 'Mostrar a paleta' })).toBeVisible();
    await expectNoPageScroll(page);
  });
}

test('a dica da paleta segue na árvore de acessibilidade e a paleta rola por dentro', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 400 });
  await page.goto('/playground');
  await page.waitForSelector('.react-flow__node');
  const palette = await openPalette(page);
  await expect(palette.locator('[id$="-dica"]')).toHaveCount(1);
  // só o item com o foco (roving) aponta para a dica
  await expect(palette.locator('button[aria-describedby$="-dica"]')).toHaveCount(1);
  expect(await palette.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
  await expectNoPageScroll(page);
});

test('a tabela de custo mantém o cabeçalho para leitor de tela e o painel de abas rola por dentro', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 400 });
  await page.goto('/playground');
  await page.waitForSelector('.react-flow__node'); // o template já traz blocos
  await page.getByRole('tab', { name: 'Custo' }).click();
  const panel = page.getByRole('tabpanel');
  const table = panel.getByRole('table', { name: 'Por bloco' });
  await expect(table).toBeVisible();
  // o `thead` só para leitor de tela segue exposto na árvore de acessibilidade
  await expect(table.locator('thead')).toHaveCount(1);
  await expect(table.getByRole('columnheader', { name: 'Item' })).toHaveCount(1);
  await expect(table.getByRole('columnheader', { name: 'Custo por mês' })).toHaveCount(1);
  // o painel de abas rola por dentro (e é ele, não a página, que absorve o excesso)
  expect(await panel.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
  await expectNoPageScroll(page);
});
