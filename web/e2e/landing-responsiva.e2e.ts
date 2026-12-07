import { expect, test } from '@playwright/test';
import { expectNoSeriousA11yViolations } from './support/axe';
import { useSiteConfig } from './support/siteConfig';

test.beforeEach(useSiteConfig);

/** Critério da #468: a landing é responsiva de 360px a 1920px. */
for (const width of [360, 1440, 1920]) {
  test(`a landing em ${width}px não rola na horizontal e mostra o CTA`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const cta = page.getByRole('main').getByRole('link', { name: 'Abrir o playground' });
    await expect(cta).toBeInViewport();
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  });
}

/** Critérios da #498: a seção de serviços não cria rolagem horizontal e os 20 ícones carregam. */
for (const width of [360, 1440, 1920]) {
  test(`os serviços cobertos em ${width}px carregam os 20 ícones sem rolar na horizontal`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const section = page.getByRole('region', { name: 'Os 20 serviços cobertos' });
    await section.scrollIntoViewIfNeeded();
    const icons = section.locator('li img');
    await expect(icons).toHaveCount(20);
    // loading="lazy": depois de rolar até a seção, nenhuma imagem pode ficar sem carregar
    await expect
      .poll(() =>
        icons.evaluateAll((all) => all.filter((i) => !(i as HTMLImageElement).naturalWidth).length),
      )
      .toBe(0);
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  });
}

test('a landing passa no axe (contraste incluso), claro e escuro', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('region', { name: 'Os 20 serviços cobertos' }).scrollIntoViewIfNeeded();
  await expectNoSeriousA11yViolations(page, 'landing com os serviços cobertos');
});
