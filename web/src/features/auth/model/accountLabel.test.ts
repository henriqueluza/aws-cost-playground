import { describe, expect, it } from 'vitest';
import { accountLabel } from './accountLabel';

describe('accountLabel', () => {
  it('com e-mail verificado, mostra o e-mail e o nomeia por inteiro', () => {
    expect(accountLabel({ email: 'pessoa@example.com' })).toEqual({
      text: 'pessoa@example.com',
      name: 'Conta de pessoa@example.com',
    });
  });

  it('sem e-mail verificado, o rótulo é "Conta"', () => {
    expect(accountLabel({ email: null })).toEqual({ text: 'Conta', name: 'Conta' });
  });
});
