import { expect, test, type Page } from '@playwright/test';
import { mockBackend } from './support/mockBackend';
import { expectNoSeriousA11yViolations } from './support/axe';
import { useSiteConfig } from './support/siteConfig';

test.beforeEach(useSiteConfig);

const LONG_EMAIL = 'maria.fernanda.albuquerque@empresa-exemplo.example.com';

/** Uma linha de 48px, sem rolagem horizontal, e cada controle (na ordem do DOM, a do foco) começa depois do anterior. */
async function expectBarFits(page: Page, width: number) {
  const bar = await page.evaluate(() => {
    const el = document.querySelector('header')!;
    const boxes = [...el.querySelectorAll<HTMLElement>('a[href], button, select')]
      .map((e) => ({
        name: e.getAttribute('aria-label') ?? e.textContent ?? '',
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
  bar.boxes.forEach((b, i) => {
    expect(b.bottom, b.name).toBeLessThanOrEqual(48);
    expect(b.right, b.name).toBeLessThanOrEqual(width);
    if (i > 0) expect(b.left, b.name).toBeGreaterThanOrEqual(bar.boxes[i - 1]!.right - 0.5);
  });
  return bar.boxes;
}

for (const width of [1024, 1280, 1440]) {
  test(`${width}px: uma linha, sem sobreposição, e a ordem do DOM (a do foco) segue a visual`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/playground');
    await expect(page.getByRole('button', { name: 'Arquivo', exact: true })).toBeVisible();
    await expectBarFits(page, width);
  });
}

/** Entra pelo botão da barra, com um e-mail longo para testar o corte. */
async function signedInBar(page: Page, baseURL: string | undefined, width: number) {
  if (baseURL === undefined) throw new Error('baseURL não configurada');
  await page.setViewportSize({ width, height: 900 });
  await mockBackend(page, baseURL, LONG_EMAIL);
  await page.goto('/playground');
  await page.locator('header').getByRole('button', { name: 'Entrar', exact: true }).click();
  const trigger = page.getByRole('button', { name: `Conta de ${LONG_EMAIL}` });
  await expect(trigger).toBeVisible();
  return trigger;
}

for (const width of [1024, 1280, 1440]) {
  test(`${width}px logado, e-mail longo: uma linha, Desfazer e Refazer inteiros, conta no limite`, async ({
    page,
    baseURL,
  }) => {
    const trigger = await signedInBar(page, baseURL, width);
    const boxes = await expectBarFits(page, width);
    // Desfazer e Refazer inteiros e sem nada por cima: cada um termina antes do controle seguinte.
    for (const name of ['Desfazer', 'Refazer']) {
      const box = boxes.find((b) => b.name === name);
      expect(box, name).toBeDefined();
      expect(box!.width, name).toBeGreaterThanOrEqual(32);
      const next = boxes[boxes.indexOf(box!) + 1]!;
      expect(next.left, name).toBeGreaterThanOrEqual(box!.right);
    }
    const mine = (await trigger.boundingBox())!;
    // Abaixo de 1280px a conta cabe nos 88px do "Entrar"; até 1439px, 160px de e-mail; depois, 200px.
    expect(mine.width).toBeLessThanOrEqual(width < 1280 ? 88 : width < 1440 ? 186 : 226);
    const clipped = await trigger.evaluate((el) => {
      const text = el.querySelector('span')!;
      return text.scrollWidth > text.clientWidth;
    });
    expect(clipped).toBe(true);
    await expect(trigger).toHaveAttribute('title', `Conta de ${LONG_EMAIL}`);
  });
}

test('menu da conta: teclado, axe nos dois temas, Conta sem recarregar e Sair', async ({
  page,
  baseURL,
}) => {
  const trigger = await signedInBar(page, baseURL, 1024);
  await page.evaluate(() => {
    (window as unknown as { keepAlive: boolean }).keepAlive = true; // some se a página recarregar
  });
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitem', { name: 'Conta' })).toBeFocused();
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
    await expectNoSeriousA11yViolations(page, `barra logada com o menu da conta (${colorScheme})`);
  }
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();

  await trigger.click();
  await page.getByRole('menuitem', { name: 'Conta' }).click();
  await expect(page).toHaveURL('/conta');
  expect(await page.evaluate(() => 'keepAlive' in window)).toBe(true);

  // A /conta ainda não tem a barra comum (fora de escopo): volta pelo histórico, sem recarregar.
  await page.goBack();
  await page.getByRole('button', { name: `Conta de ${LONG_EMAIL}` }).click();
  await page.getByRole('menuitem', { name: 'Sair' }).click();
  await expect(page.getByRole('button', { name: 'Entrar', exact: true }).first()).toBeVisible();
});

test('o menu Arquivo abre por teclado, devolve o foco e o axe passa nos dois temas', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/playground');
  const trigger = page.getByRole('button', { name: 'Arquivo', exact: true });
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitem', { name: 'Novo design' })).toBeFocused();
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
    await expectNoSeriousA11yViolations(page, `barra com o menu aberto (${colorScheme})`);
  }
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});
