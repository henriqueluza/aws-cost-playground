import type { Page } from '@playwright/test';

/** Abre o menu "Arquivo" da barra e ativa um item (Novo design, Abrir arquivo, Baixar JSON). */
export async function chooseFileItem(page: Page, name: string): Promise<void> {
  await page.getByRole('button', { name: 'Arquivo', exact: true }).click();
  await page.getByRole('menuitem', { name }).click();
}
