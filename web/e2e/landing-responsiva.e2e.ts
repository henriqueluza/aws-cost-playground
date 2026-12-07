import { expect, test } from '@playwright/test';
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
