import { expect, type Page } from '@playwright/test';

/** Abre a paleta se ela estiver recolhida (em 1440 px ela abre recolhida) e a devolve. */
export async function openPalette(page: Page) {
  const show = page.getByRole('button', { name: 'Mostrar a paleta' });
  if (await show.isVisible()) await show.click();
  const palette = page.getByRole('complementary', { name: 'Paleta' });
  await expect(palette.getByRole('button', { name: 'S3', exact: true })).toBeVisible();
  return palette;
}
