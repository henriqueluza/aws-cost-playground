import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { expectNoAxeViolations } from '../../test/axe';
import { readRepoFile } from '../../test/css';
import { ThemeToggle } from './ThemeToggle';

const html = document.documentElement;
const theme = () => html.getAttribute('data-theme');
const button = (name: string) => screen.getByRole('button', { name });
const runThemeJs = (systemDark: boolean) => {
  vi.stubGlobal('matchMedia', () => ({ matches: systemDark, addEventListener: () => undefined }));
  new Function(readRepoFile('web/public/theme.js'))();
};

describe('ThemeToggle', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    localStorage.clear();
    html.removeAttribute('data-theme');
  });

  it('nomeia a ação, alterna por teclado e passa no axe', async () => {
    runThemeJs(false);
    const { container } = render(<ThemeToggle />);
    await expectNoAxeViolations(container);
    await userEvent.tab();
    expect(button('Usar tema escuro')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(button('Usar tema claro')).toBeInTheDocument();
    await userEvent.keyboard(' ');
    expect(button('Usar tema escuro')).toBeInTheDocument();
  });

  it('grava a escolha e o data-theme juntos, e o theme.js a reaplica ao recarregar', async () => {
    runThemeJs(false);
    render(<ThemeToggle />);
    await userEvent.click(button('Usar tema escuro'));
    expect([theme(), localStorage.getItem('acp-theme')]).toEqual(['dark', 'dark']);
    html.removeAttribute('data-theme'); // recarga
    runThemeJs(false);
    expect(theme()).toBe('dark');
  });

  it('sem escolha gravada, segue o prefers-color-scheme', () => {
    runThemeJs(true);
    render(<ThemeToggle />);
    expect(theme()).toBe('dark');
    expect(localStorage.getItem('acp-theme')).toBeNull();
  });

  it('a troca feita em outra aba chega pelo evento storage', async () => {
    runThemeJs(false);
    render(<ThemeToggle />);
    await act(async () => {
      window.dispatchEvent(new StorageEvent('storage', { key: 'acp-theme', newValue: 'dark' }));
    });
    expect(theme()).toBe('dark');
    expect(button('Usar tema claro')).toBeInTheDocument();
  });

  it('com o storage bloqueado, o tema muda na sessão e nada lança', async () => {
    runThemeJs(false);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('bloqueado', 'SecurityError');
    });
    render(<ThemeToggle />);
    await userEvent.click(button('Usar tema escuro'));
    expect(theme()).toBe('dark');
  });
});
