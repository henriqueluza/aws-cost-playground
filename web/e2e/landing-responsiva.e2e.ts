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

/** Critérios da #499: as seções de texto cabem na largura, sem rolagem horizontal. */
for (const width of [360, 1440, 1920]) {
  test(`"Como o número nasce" e "O que a estimativa é" em ${width}px cabem na tela`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    for (const name of ['Como o número nasce', 'O que a estimativa é, e o que não é']) {
      const section = page.getByRole('region', { name });
      await section.scrollIntoViewIfNeeded();
      const box = await section.boundingBox();
      expect(box?.x).toBeGreaterThanOrEqual(0);
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(width);
    }
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  });
}

/** Critérios da #469: o rodapé cabe na largura e os links levam às páginas que existem. */
for (const width of [360, 1440, 1920]) {
  test(`o rodapé em ${width}px mostra o aviso de não afiliação sem rolar na horizontal`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const footer = page.getByRole('contentinfo');
    await footer.scrollIntoViewIfNeeded();
    await expect(footer.getByText(/não é afiliado, patrocinado nem endossado/)).toBeInViewport();
    const box = await footer.boundingBox();
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(width);
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  });
}

for (const [link, heading] of [
  ['Privacidade', 'Política de privacidade'],
  ['Termos', 'Termos de uso'],
] as const) {
  test(`o link "${link}" do rodapé abre a página`, async ({ page }) => {
    await page.goto('/');
    await page.getByRole('contentinfo').getByRole('link', { name: link }).click();
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
  });
}

test('a landing passa no axe (contraste incluso), claro e escuro', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('contentinfo').scrollIntoViewIfNeeded();
  await expectNoSeriousA11yViolations(page, 'landing completa, com o rodapé');
});
