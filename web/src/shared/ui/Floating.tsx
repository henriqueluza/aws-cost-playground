import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { FocusEvent, KeyboardEvent, ReactElement, ReactNode } from 'react';
import styles from './Floating.module.css';

/** Props que o gatilho deve receber: espalhe-as no botão. */
export type FloatingTriggerProps = {
  onClick: () => void;
  'aria-expanded': boolean;
  'aria-controls': string | undefined;
  'aria-haspopup': 'dialog';
};

export type FloatingAlign = 'start' | 'end';
type Placement = { side: 'bottom' | 'top'; align: FloatingAlign };
type Size = { width: number; height: number };

export type FloatingProps = {
  /** Nome acessível do painel. Texto da interface, nunca HTML. */
  label: string;
  /** O botão que abre: um único elemento (sem Fragment nem wrapper, o componente devolve o foco
   *  ao primeiro filho da raiz). Espalhe `props` nele; o nome acessível e o tamanho do alvo
   *  (`IconButton`: 32px; mínimo WCAG 2.5.8: 24px) são do botão. */
  trigger: (props: FloatingTriggerProps) => ReactElement;
  /** Conteúdo do painel (texto e links). O foco continua no gatilho; Tab entra no painel. */
  children: ReactNode;
  /** Borda do gatilho a que o painel se alinha; vira sozinho se não couber na viewport. */
  align?: FloatingAlign;
};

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

/** Base do `Popover`: gatilho, painel posicionado em CSS, Esc, clique fora e foco. */
export function Floating({ label, trigger, children, align = 'start' }: FloatingProps) {
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState<Placement | null>(null);
  // Cada pedido de devolver o foco soma 1; o efeito abaixo o cumpre depois de o painel sair.
  const [restores, setRestores] = useState(0);

  const close = useCallback((restoreFocus: boolean) => {
    setOpen(false);
    setPlacement(null);
    if (restoreFocus) setRestores((n) => n + 1);
  }, []);
  const toggle = useCallback(() => (open ? close(false) : setOpen(true)), [open, close]);

  useEffect(() => {
    // O gatilho é sempre o primeiro filho da raiz.
    const el = rootRef.current?.firstElementChild;
    if (restores > 0 && el instanceof HTMLElement) el.focus();
  }, [restores]);

  // Antes da pintura: vira o painel se não couber.
  useLayoutEffect(() => {
    const [root, panel] = [rootRef.current, panelRef.current];
    if (!open || root === null || panel === null) return;
    setPlacement(
      place(
        root.getBoundingClientRect(),
        { width: panel.offsetWidth, height: panel.offsetHeight },
        { width: window.innerWidth, height: window.innerHeight },
        align,
      ),
    );
  }, [open, align]);

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) close(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open, close]);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const inPanel = panelRef.current?.contains(event.target as Node) === true;
    if (inPanel && (event.key === 'Backspace' || event.key === 'Delete')) {
      // O nativo chegaria ao `document`, onde o React Flow apaga o bloco selecionado.
      event.stopPropagation();
    } else if (open && event.key === 'Escape' && !event.nativeEvent.isComposing) {
      event.stopPropagation();
      close(true);
    }
  }

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    // `relatedTarget` nulo é clique em área sem foco ou troca de janela: o clique fora cuida disso.
    const next = event.relatedTarget;
    if (open && next instanceof Node && !event.currentTarget.contains(next)) close(false);
  }

  return (
    <div ref={rootRef} className={styles.root} onKeyDown={handleKeyDown} onBlur={handleBlur}>
      {trigger({
        onClick: toggle,
        'aria-expanded': open,
        'aria-controls': open ? panelId : undefined,
        'aria-haspopup': 'dialog',
      })}
      {open && (
        <div
          ref={panelRef}
          id={panelId}
          role="dialog"
          aria-label={label}
          tabIndex={-1}
          className={styles.panel}
          data-side={placement?.side ?? 'bottom'}
          data-align={placement?.align ?? align}
        >
          {children}
        </div>
      )}
    </div>
  );
}
