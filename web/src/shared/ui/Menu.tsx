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

/** Só http(s) absoluto (sem credenciais) ou caminho começando em `/` ou `#`. Recusa outros
 *  esquemas, `//host`, `\\host`, espaço e controle em qualquer posição (`java\tscript:`). */
export function isSafeHref(href: string): boolean {
  if (/[\p{Cc}\s]/u.test(href)) return false;
  if (/^\/(?![/\\])|^#/.test(href)) return true;
  if (!/^https?:\/\/[^/\\]/i.test(href)) return false;
  try {
    const { username, password } = new URL(href);
    return username === '' && password === '';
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
          if (!event.repeat) event.currentTarget.click();
        }
      }}
    >
      {children}
    </a>
  );
}
