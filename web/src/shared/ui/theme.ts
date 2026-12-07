export type Theme = 'light' | 'dark'; // DESIGN.md, "Como o tema é escolhido"; o `theme.js` pinta primeiro
const KEY = 'acp-theme';
const root = () => document.documentElement;
const isTheme = (value: unknown): value is Theme => value === 'light' || value === 'dark';

function systemTheme(): Theme {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** O tema em vigor é o `data-theme` do `<html>`, que o `theme.js` já deixou certo. */
export const currentTheme = (): Theme => (root().dataset.theme === 'dark' ? 'dark' : 'light');

/** Grava o atributo e a escolha juntos; com o storage bloqueado, a troca vale só na sessão. */
export function chooseTheme(theme: Theme): void {
  root().dataset.theme = theme;
  try {
    window.localStorage.setItem(KEY, theme);
  } catch {
    /* storage bloqueado ou cheio */
  }
}

/** Reage ao `data-theme` e à troca feita em outra aba (evento `storage`; chave nula = limpeza). */
export function subscribeTheme(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(root(), { attributes: true, attributeFilter: ['data-theme'] });
  const onStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== KEY) return;
    root().dataset.theme = isTheme(event.newValue) ? event.newValue : systemTheme();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    observer.disconnect();
    window.removeEventListener('storage', onStorage);
  };
}
