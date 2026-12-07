import {
  createContext,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { FocusEvent, KeyboardEvent, ReactElement, ReactNode } from 'react';
import styles from './Floating.module.css';

/** Props que o gatilho deve receber: espalhe-as no botão. */
export type FloatingTriggerProps = {
  onClick: () => void;
  'aria-expanded': boolean;
  'aria-controls': string | undefined;
  'aria-haspopup': 'dialog' | 'menu';
};

export type FloatingAlign = 'start' | 'end';
type Placement = { side: 'bottom' | 'top'; align: FloatingAlign };
type Size = { width: number; height: number };

export type FloatingProps = {
  role: 'dialog' | 'menu';
  /** Nome acessível do painel. Texto da interface, nunca HTML. */
  label: string;
  trigger: (props: FloatingTriggerProps) => ReactElement;
  children: ReactNode;
  /** Borda do gatilho a que o painel se alinha; vira sozinho se não couber na viewport. */
  align?: FloatingAlign;
};

/** Fecha o painel e devolve o foco ao gatilho; os itens de menu usam ao ativar. */
export const FloatingContext = createContext<() => void>(() => undefined);

/** Onde o painel cabe: embaixo e no `align` pedido; senão vira para cima e/ou para a outra borda. */
export function place(
  trigger: DOMRect,
  panel: Size,
  viewport: Size,
  align: FloatingAlign,
): Placement {
  const fits = (a: FloatingAlign) =>
    a === 'start' ? trigger.left + panel.width <= viewport.width : trigger.right - panel.width >= 0;
  const other = align === 'start' ? 'end' : 'start';
  const below = viewport.height - trigger.bottom;
  return {
    // Se nenhum cabe, fica o pedido: passar pela direita ainda rola; pela esquerda, não.
    align: !fits(align) && fits(other) ? other : align,
    side: panel.height <= below || trigger.top <= below ? 'bottom' : 'top',
  };
}

const ITEMS = '[role="menuitem"]';
type OpenAt = 'first' | 'last';

/** Base de `Popover` e `Menu`: gatilho, painel posicionado em CSS, Esc, clique fora e foco. */
export function Floating({ role, label, trigger, children, align = 'start' }: FloatingProps) {
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [openAt, setOpenAt] = useState<OpenAt | null>(null);
  const [placement, setPlacement] = useState<Placement | null>(null);
  const open = openAt !== null;

  // O gatilho é sempre o primeiro filho da raiz.
  const triggerEl = () => rootRef.current?.firstElementChild;
  // Cada pedido de devolver o foco soma 1; o efeito abaixo o cumpre depois de o painel sair.
  const [restores, setRestores] = useState(0);
  const close = useCallback((restoreFocus: boolean) => {
    setOpenAt(null);
    setPlacement(null);
    if (restoreFocus) setRestores((n) => n + 1);
  }, []);
  const closeAndRestore = useCallback(() => close(true), [close]);
  const toggle = useCallback(() => (open ? close(false) : setOpenAt('first')), [open, close]);

  // Antes da pintura: vira o painel se não couber e, no menu, foca o primeiro (ou último) item.
  useLayoutEffect(() => {
    const [root, panel] = [rootRef.current, panelRef.current];
    if (openAt === null || root === null || panel === null) return;
    setPlacement(
      place(
        root.getBoundingClientRect(),
        { width: panel.offsetWidth, height: panel.offsetHeight },
        { width: window.innerWidth, height: window.innerHeight },
        align,
      ),
    );
    if (role === 'menu') {
      const items = panel.querySelectorAll<HTMLElement>(ITEMS);
      (openAt === 'first' ? items[0] : items[items.length - 1])?.focus({ preventScroll: true });
    }
  }, [openAt, align, role]);

  useEffect(() => {
    const el = triggerEl();
    if (restores > 0 && el instanceof HTMLElement) el.focus();
  }, [restores]);

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) close(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open, close]);

  function moveFocus(event: KeyboardEvent, items: HTMLElement[]) {
    const at = items.indexOf(document.activeElement as HTMLElement);
    const target = {
      ArrowDown: items[(at + 1) % items.length],
      ArrowUp: items[(at <= 0 ? items.length : at) - 1],
      Home: items[0],
      End: items[items.length - 1],
    }[event.key as 'ArrowDown' | 'ArrowUp' | 'Home' | 'End'];
    if (target === undefined) return;
    event.preventDefault();
    event.stopPropagation();
    target.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const panel = panelRef.current;
    const inPanel = panel?.contains(event.target as Node) === true;
    if (inPanel && (event.key === 'Backspace' || event.key === 'Delete')) {
      // O nativo chegaria ao `document`, onde o React Flow apaga o bloco selecionado.
      event.stopPropagation();
    } else if (open && event.key === 'Escape' && !event.nativeEvent.isComposing) {
      event.stopPropagation();
      close(true);
    } else if (role === 'menu' && inPanel && panel !== null) {
      moveFocus(event, Array.from(panel.querySelectorAll<HTMLElement>(ITEMS)));
    } else if (role === 'menu' && !open && event.target === triggerEl()) {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      event.preventDefault();
      event.stopPropagation();
      setOpenAt(event.key === 'ArrowDown' ? 'first' : 'last');
    }
  }

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    // `relatedTarget` nulo é clique em área sem foco ou troca de janela: o clique fora cuida disso.
    const next = event.relatedTarget;
    if (open && next instanceof Node && !event.currentTarget.contains(next)) close(false);
  }

  return (
    <FloatingContext value={closeAndRestore}>
      <div ref={rootRef} className={styles.root} onKeyDown={handleKeyDown} onBlur={handleBlur}>
        {trigger({
          onClick: toggle,
          'aria-expanded': open,
          'aria-controls': open ? panelId : undefined,
          'aria-haspopup': role,
        })}
        {open && (
          <div
            ref={panelRef}
            id={panelId}
            role={role}
            aria-label={label}
            aria-orientation={role === 'menu' ? 'vertical' : undefined}
            tabIndex={-1}
            className={`${styles.panel} ${role === 'menu' ? styles.menu : styles.popover}`}
            data-side={placement?.side ?? 'bottom'}
            data-align={placement?.align ?? align}
          >
            {children}
          </div>
        )}
      </div>
    </FloatingContext>
  );
}
