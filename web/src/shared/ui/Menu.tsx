import { use } from 'react';
import type { MouseEvent, ReactElement, ReactNode } from 'react';
import { Floating, FloatingContext } from './Floating';
import type { FloatingAlign, FloatingTriggerProps } from './Floating';
import styles from './Floating.module.css';

export type MenuProps = {
  /** Nome acessível do menu. Texto da interface, nunca HTML. */
  label: string;
  /** O botão que abre. Espalhe `props` nele; o nome acessível do botão é seu. */
  trigger: (props: FloatingTriggerProps) => ReactElement;
  /** `MenuItem` e `MenuLink`, e só eles. */
  children: ReactNode;
  align?: FloatingAlign;
};

/** Menu (`role=menu`): setas, Home/End, Enter ativa, Esc fecha. Ativar um item fecha o menu e
 *  devolve o foco ao gatilho. */
export function Menu(props: MenuProps) {
  return <Floating role="menu" {...props} />;
}

export type MenuItemProps = {
  children: ReactNode;
  onSelect: (event: MouseEvent<HTMLButtonElement>) => void;
};

/** Item-botão. */
export function MenuItem({ children, onSelect }: MenuItemProps) {
  const close = use(FloatingContext);
  return (
    <button
      type="button"
      role="menuitem"
      tabIndex={-1}
      className={styles.item}
      onClick={(event) => {
        onSelect(event);
        close();
      }}
    >
      {children}
    </button>
  );
}

export type MenuLinkProps = {
  children: ReactNode;
  /** Caminho (`/conta`), âncora ou URL http(s); qualquer outro esquema (`javascript:`) lança. */
  href: string;
  /** Opcional: o app pode chamar `event.preventDefault()` e navegar pelo roteador. */
  onSelect?: (event: MouseEvent<HTMLAnchorElement>) => void;
};

function assertSafeHref(href: string): void {
  const { protocol } = new URL(href, 'https://base.invalid');
  if (protocol !== 'https:' && protocol !== 'http:') throw new Error('MenuLink: href inseguro');
}

/** Item-link. Sem sublinhado: no menu o item já é o alvo (DESIGN.md, "Links"). */
export function MenuLink({ children, href, onSelect }: MenuLinkProps) {
  const close = use(FloatingContext);
  assertSafeHref(href);
  return (
    <a
      href={href}
      role="menuitem"
      tabIndex={-1}
      className={styles.item}
      onClick={(event) => {
        onSelect?.(event);
        close();
      }}
    >
      {children}
    </a>
  );
}
