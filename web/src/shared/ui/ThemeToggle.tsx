import { useSyncExternalStore } from 'react';
import { IconButton } from './Button';
import { chooseTheme, currentTheme, subscribeTheme } from './theme';

const MOON = 'M13.5 9.5A5.5 5.5 0 0 1 6.5 2.5a5.5 5.5 0 1 0 7 7Z';
const SUN =
  'M8 5.25a2.75 2.75 0 1 0 0 5.5 2.75 2.75 0 0 0 0-5.5ZM8 1.5v1.25M8 13.25v1.25M1.5 8h1.25M13.25 8h1.25M3.4 3.4l.9.9M11.7 11.7l.9.9M3.4 12.6l.9-.9M11.7 4.3l.9-.9';

/** O tema em vigor, para quem troca de imagem junto com ele. */
export function useTheme() {
  return useSyncExternalStore(subscribeTheme, currentTheme, () => 'light' as const);
}

/** Alterna claro e escuro. O nome e o ícone mostram a ação: lua leva ao escuro, sol ao claro. */
export function ThemeToggle() {
  const theme = useTheme();
  const dark = theme === 'dark';
  return (
    <IconButton
      aria-label={dark ? 'Usar tema claro' : 'Usar tema escuro'}
      onClick={() => chooseTheme(dark ? 'light' : 'dark')}
    >
      <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      >
        <path d={dark ? SUN : MOON} />
      </svg>
    </IconButton>
  );
}
