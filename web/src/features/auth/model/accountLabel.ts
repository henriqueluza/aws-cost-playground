import type { AuthUser } from './session';

/** O que o gatilho do menu da conta mostra e como se chama para quem não o vê inteiro. */
export type AccountLabel = {
  /** Texto visível; a reticência vem do CSS, então o valor completo segue no DOM. */
  readonly text: string;
  /** Nome acessível e dica: o e-mail completo, que a barra estreita corta. */
  readonly name: string;
};

/** Só o e-mail verificado nomeia a conta; sem ele o rótulo é "Conta". Nada além de `email` entra. */
export function accountLabel(user: Pick<AuthUser, 'email'>): AccountLabel {
  return user.email === null
    ? { text: 'Conta', name: 'Conta' }
    : { text: user.email, name: `Conta de ${user.email}` };
}
