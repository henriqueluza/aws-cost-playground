import { expect, test, type Page } from '@playwright/test';
import { E2E_EMAIL, mockBackend } from './support/mockBackend';

/**
 * Cadastro pelo login gerenciado (#465). A chave `selfSignupEnabled` do `/config.json` decide se o
 * site oferece "Criar conta"; staging e produção a mantêm `false`, e o passo para reabrir está em
 * `docs/runbooks/setup-aws.md` ("Reabrir o cadastro").
 */
test.use({ viewport: { width: 1440, height: 900 } });

const headerButton = (page: Page, name: string) =>
  page.locator('header').getByRole('button', { name, exact: true });

async function open(page: Page, baseURL: string | undefined, selfSignupEnabled: boolean) {
  if (baseURL === undefined) throw new Error('baseURL não configurada');
  const backend = await mockBackend(page, baseURL, E2E_EMAIL, { selfSignupEnabled });
  await page.goto('/playground');
  await expect(headerButton(page, 'Entrar')).toBeVisible();
  return backend;
}

test('cadastro aberto: "Criar conta" leva ao cadastro e volta pelo callback com sessão', async ({
  page,
  baseURL,
}) => {
  const backend = await open(page, baseURL, true);

  const callback = page.waitForRequest((request) =>
    new URL(request.url()).pathname.startsWith('/auth/callback'),
  );
  await headerButton(page, 'Criar conta').click();
  await callback;

  await expect(page.getByRole('button', { name: `Conta de ${E2E_EMAIL}` })).toBeVisible();
  await expect(page).toHaveURL('/playground');
  await expect(headerButton(page, 'Criar conta')).toHaveCount(0);
  expect(backend.loginScreens).toEqual(['/signup']);
});

test('cadastro fechado: sem "Criar conta", e o único caminho é o login', async ({
  page,
  baseURL,
}) => {
  const backend = await open(page, baseURL, false);
  await expect(headerButton(page, 'Criar conta')).toHaveCount(0);

  await headerButton(page, 'Entrar').click();
  await expect(page.getByRole('button', { name: `Conta de ${E2E_EMAIL}` })).toBeVisible();
  // O site nunca monta o caminho de cadastro: só a tela de login foi aberta.
  expect(backend.loginScreens).toEqual(['/oauth2/authorize']);
});
