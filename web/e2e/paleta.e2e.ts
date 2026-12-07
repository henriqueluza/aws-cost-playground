import { expect, test } from '@playwright/test';
import { expectNoSeriousA11yViolations } from './support/axe';
import { openPalette } from './support/palette';
import { useSiteConfig } from './support/siteConfig';

test.beforeEach(useSiteConfig);

test('a paleta colorida passa no axe (contraste incluso), claro e escuro', async ({ page }) => {
  await page.goto('/playground');
  await page.waitForSelector('.react-flow__node'); // openPalette não espera o editor montar
  const palette = await openPalette(page);
  await expectNoSeriousA11yViolations(page, 'editor com a paleta aberta');

  const item = palette.getByRole('button', { name: 'S3', exact: true });
  const look = () =>
    item.evaluate((el) => {
      const { backgroundColor, boxShadow, outlineStyle } = getComputedStyle(el);
      return { backgroundColor, boxShadow, outlineStyle };
    });
  const rest = await look();
  await item.hover();
  // o hover aparece sem trocar o fundo da categoria
  await expect.poll(async () => (await look()).boxShadow).not.toBe(rest.boxShadow);
  expect((await look()).backgroundColor).toBe(rest.backgroundColor);

  await palette.getByRole('textbox', { name: 'Buscar bloco' }).focus();
  await page.keyboard.press('ArrowDown');
  const focused = palette.locator('button:focus-visible');
  await expect(focused).toHaveCSS('outline-style', 'solid');
  await expect(focused).not.toHaveCSS('outline-width', '0px');
});
