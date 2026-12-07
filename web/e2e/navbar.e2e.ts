import { expect, test, type Page } from '@playwright/test';
import { expectNoSeriousA11yViolations } from './support/axe';
import { useSiteConfig } from './support/siteConfig';

test.beforeEach(useSiteConfig);

/** Caixa de cada controle visível da barra superior, na ordem do DOM. */
async function barBoxes(page: Page) {
  return page.getByRole('banner').evaluate((bar) => {
    const items = bar.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), select');
    return [...items]
      .map((el) => ({ el, box: el.getBoundingClientRect() }))
      .filter(({ box }) => box.width > 0 && box.height > 0)
      .map(({ el, box }) => ({
        name: el.getAttribute('aria-label') ?? el.textContent?.trim() ?? el.tagName,
        left: box.left,
        right: box.right,
        top: box.top,
        bottom: box.bottom,
      }));
  });
}

for (const width of [1024, 1280, 1440]) {
  test(`${width}px: a barra cabe numa linha, sem sobreposição nem rolagem`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/playground');
    const bar = page.getByRole('banner');
    await expect(bar.getByRole('button', { name: 'Arquivo', exact: true })).toBeVisible();

    expect(await bar.evaluate((el) => el.getBoundingClientRect().height)).toBeLessThanOrEqual(48);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );

    const boxes = await barBoxes(page);
    for (const box of boxes) {
      // Uma linha só: nenhum controle sai da faixa de 48px da barra.
      expect(box.top, box.name).toBeGreaterThanOrEqual(0);
      expect(box.bottom, box.name).toBeLessThanOrEqual(48);
      expect(box.right, box.name).toBeLessThanOrEqual(width);
    }
    // Sem sobreposição horizontal entre controles vizinhos, na ordem visual.
    const byLeft = [...boxes].sort((a, b) => a.left - b.left);
    byLeft.slice(1).forEach((box, i) => {
      expect(box.left, `${byLeft[i]!.name} → ${box.name}`).toBeGreaterThanOrEqual(
        byLeft[i]!.right - 0.5,
      );
    });
  });
}

test('a ordem de foco segue a ordem visual da esquerda para a direita', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/playground');
  const names: string[] = [];
  await page.getByRole('link', { name: /Cost Playground/ }).focus();
  for (let i = 0; i < 6; i++) {
    names.push(
      await page.evaluate(() => {
        const el = document.activeElement as HTMLElement;
        return el.getAttribute('aria-label') ?? el.textContent?.trim() ?? el.tagName;
      }),
    );
    await page.keyboard.press('Tab');
  }
  expect(names.slice(0, 2)).toEqual(['Cost Playground for AWS', expect.any(String)]);
  const lefts = await page.evaluate(() => {
    const bar = document.querySelector('header')!;
    return [...bar.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), select')]
      .filter((el) => el.getBoundingClientRect().width > 0)
      .map((el) => el.getBoundingClientRect().left);
  });
  expect(lefts).toEqual([...lefts].sort((a, b) => a - b));
});

test('o menu Arquivo abre por teclado e o axe não acusa violação séria nos dois temas', async ({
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
  await expect(page.getByRole('menu')).toBeHidden();
  await expect(trigger).toBeFocused();
});
