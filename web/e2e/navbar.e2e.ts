import { expect, test } from '@playwright/test';
import { expectNoSeriousA11yViolations } from './support/axe';
import { useSiteConfig } from './support/siteConfig';

test.beforeEach(useSiteConfig);

for (const width of [1024, 1280, 1440]) {
  test(`${width}px: uma linha, sem sobreposição, e o foco segue a ordem visual`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/playground');
    await expect(page.getByRole('button', { name: 'Arquivo', exact: true })).toBeVisible();
    const bar = await page.evaluate(() => {
      const el = document.querySelector('header')!;
      const boxes = [...el.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), select')]
        .map((e) => ({
          name: e.textContent?.trim() || e.tagName,
          ...e.getBoundingClientRect().toJSON(),
        }))
        .filter((b) => b.width > 0);
      return {
        height: el.getBoundingClientRect().height,
        scroll: document.documentElement.scrollWidth,
        boxes,
      };
    });
    expect(bar.height).toBeLessThanOrEqual(48);
    expect(bar.scroll).toBeLessThanOrEqual(width);
    // Na ordem do DOM (a do foco), cada controle começa depois do fim do anterior, dentro dos 48px.
    bar.boxes.forEach((b, i) => {
      expect(b.top, b.name).toBeGreaterThanOrEqual(0);
      expect(b.bottom, b.name).toBeLessThanOrEqual(48);
      expect(b.right, b.name).toBeLessThanOrEqual(width);
      if (i > 0) expect(b.left, b.name).toBeGreaterThanOrEqual(bar.boxes[i - 1]!.right - 0.5);
    });
  });
}

test('o menu Arquivo abre por teclado, devolve o foco e o axe passa nos dois temas', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/playground');
  const trigger = page.getByRole('button', { name: 'Arquivo', exact: true });
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitem', { name: 'Novo design' })).toBeFocused();
  await expectNoSeriousA11yViolations(page, 'barra com o menu Arquivo aberto');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});
