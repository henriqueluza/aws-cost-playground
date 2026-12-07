import type { KeyboardEvent, MouseEvent, ReactNode } from 'react';
import { Floating, useFloatingClose } from './Floating';
import type { FloatingProps } from './Floating';
import styles from './Menu.module.css';

export type MenuProps = Omit<FloatingProps, 'role'>;

/** Menu de ações (`role=menu`) ao lado do gatilho. Teclado: setas circulares, Home/End, Enter e
 *  Espaço ativam, Esc fecha; ArrowDown/ArrowUp no gatilho abrem no primeiro/último item. */
export function Menu(props: MenuProps) {
  return <Floating {...props} role="menu" />;
}

export type MenuItemProps = {
  children: ReactNode;
  onClick: () => void;
};

/** Item-botão: ativar (clique, Enter, Espaço) executa `onClick` e fecha o menu. */
export function MenuItem({ children, onClick }: MenuItemProps) {
  const close = useFloatingClose();
  return (
    <button
      type="button"
      role="menuitem"
      tabIndex={-1}
      className={styles.item}
      onClick={() => {
        onClick();
        close();
      }}
    >
      {children}
    </button>
  );
}

/** Só http(s) absoluto ou caminho relativo. Recusa outros esquemas (`javascript:`, `data:`…),
 *  `//host` e `\\host` (outro site) e caracteres de controle (`java\tscript:`). */
export function isSafeHref(href: string): boolean {
  // eslint-disable-next-line no-control-regex
  if (href === '' || /[\u0000-\u001f\u007f]/.test(href) || href !== href.trim()) return false;
  if (/^[/\\]{2}/.test(href) || /^\/\\/.test(href)) return false;
  const base = 'https://base.invalid';
  try {
    const url = new URL(href, base);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return false;
    return url.origin === base || /^https?:\/\/[^/\\]/i.test(href);
  } catch {
    return false;
  }
}

export type MenuLinkProps = {
  children: ReactNode;
  /** http(s) ou caminho relativo; qualquer outro valor não renderiza o item. */
  href: string;
};

/** Item-link (`<a href>`): ativar navega e fecha o menu. Sem sublinhado (DESIGN.md, "Links"). */
export function MenuLink({ children, href }: MenuLinkProps) {
  const close = useFloatingClose();
  if (!isSafeHref(href)) return null;
  return (
    <a
      href={href}
      role="menuitem"
      tabIndex={-1}
      className={styles.item}
      onClick={(event: MouseEvent<HTMLAnchorElement>) => {
        if (!event.defaultPrevented) close();
      }}
      onKeyDown={(event: KeyboardEvent<HTMLAnchorElement>) => {
        if (event.key === ' ') {
          event.preventDefault();
          event.currentTarget.click();
        }
      }}
    >
      {children}
    </a>
  );
}
