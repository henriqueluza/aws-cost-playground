import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

export async function chooseFileItem(name: string): Promise<void> {
  await userEvent.click(screen.getByRole('button', { name: 'Arquivo' }));
  await userEvent.click(await screen.findByRole('menuitem', { name }));
}
