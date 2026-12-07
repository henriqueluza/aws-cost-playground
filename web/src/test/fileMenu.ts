import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

/** Abre o menu "Arquivo" da barra do editor e ativa um dos itens (Novo design, Abrir arquivo, Baixar JSON). */
export async function chooseFileItem(name: string): Promise<void> {
  await userEvent.click(screen.getByRole('button', { name: 'Arquivo' }));
  await userEvent.click(await screen.findByRole('menuitem', { name }));
}
