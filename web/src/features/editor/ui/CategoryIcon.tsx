import type { ReactElement } from 'react';
import type { CanvasCategory } from '../model/canvasModel';

/** Ícones próprios no estilo do Lucide (DESIGN.md); sem o pacote como dependência, e sem ícone da AWS. */
export type IconName =
  | CanvasCategory
  | 'globe'
  | 'info'
  | 'plus'
  | 'minus'
  | 'fit'
  | 'undo'
  | 'redo'
  | 'panel-collapse'
  | 'panel-expand'
  | 'edge-data'
  | 'edge-runs-on'
  | 'edge-logs';

const SHAPES: Record<IconName, ReactElement> = {
  compute: (
    <>
      <rect x="3.5" y="3.5" width="9" height="9" rx="1.5" />
      <rect x="6" y="6" width="4" height="4" />
      <path d="M6 1.5v2M10 1.5v2M6 12.5v2M10 12.5v2M1.5 6h2M1.5 10h2M12.5 6h2M12.5 10h2" />
    </>
  ),
  data: (
    <>
      <ellipse cx="8" cy="3.5" rx="5" ry="2" />
      <path d="M3 3.5v9c0 1.1 2.24 2 5 2s5-.9 5-2v-9M3 8c0 1.1 2.24 2 5 2s5-.9 5-2" />
    </>
  ),
  network: (
    <>
      <rect x="5.5" y="1.5" width="5" height="4" rx="1" />
      <rect x="1.5" y="10.5" width="4" height="4" rx="1" />
      <rect x="10.5" y="10.5" width="4" height="4" rx="1" />
      <path d="M8 5.5v2.5M3.5 10.5V8h9v2.5" />
    </>
  ),
  security: (
    <>
      <path d="M8 14.5s5.5-2 5.5-6.5V3L8 1.5 2.5 3v5c0 4.5 5.5 6.5 5.5 6.5Z" />
      <path d="m5.75 8 1.6 1.6 3-3.2" />
    </>
  ),
  ops: <path d="M14.5 8h-2.7l-2 5.5-3.6-11L4.2 8H1.5" />,
  plus: <path d="M8 3v10M3 8h10" />,
  minus: <path d="M3 8h10" />,
  fit: <path d="M2 5.5V2h3.5M10.5 2H14v3.5M14 10.5V14h-3.5M5.5 14H2v-3.5" />,
  undo: <path d="M5.5 3 3 5.5 5.5 8M3 5.5h6.5a3.5 3.5 0 0 1 0 7H6" />,
  redo: <path d="M10.5 3 13 5.5 10.5 8M13 5.5H6.5a3.5 3.5 0 0 0 0 7H10" />,
  // Os três do tipo de aresta: setas em duas mãos (dados), pilha sob uma caixa (executa em), linhas de texto (logs).
  'edge-data': <path d="M2 5.5h11M10.5 3 13 5.5 10.5 8M14 10.5H3M5.5 8 3 10.5 5.5 13" />,
  'edge-runs-on': (
    <>
      <rect x="2.5" y="2" width="11" height="4" rx="1" />
      <rect x="2.5" y="10" width="11" height="4" rx="1" />
      <path d="M8 6v4M6 8.2 8 10l2-1.8" />
    </>
  ),
  'edge-logs': <path d="M3 3.5h10M3 6.5h10M3 9.5h6.5M3 12.5h8" />,
  'panel-collapse': (
    <>
      <rect x="2" y="2.5" width="12" height="11" rx="2" />
      <path d="M6 2.5v11M10.5 6 8.5 8l2 2" />
    </>
  ),
  'panel-expand': (
    <>
      <rect x="2" y="2.5" width="12" height="11" rx="2" />
      <path d="M6 2.5v11M8.5 6l2 2-2 2" />
    </>
  ),
  info: (
    <>
      <circle cx="8" cy="8" r="6.5" />
      <path d="M8 7.25v4M8 4.75v.01" />
    </>
  ),
  globe: (
    <>
      <circle cx="8" cy="8" r="6.5" />
      <path d="M1.5 8h13M8 1.5c1.8 1.8 2.7 4 2.7 6.5S9.8 12.7 8 14.5C6.2 12.7 5.3 10.5 5.3 8S6.2 3.3 8 1.5Z" />
    </>
  ),
};

/** Ícone decorativo de 16px; o nome acessível vem do elemento que o contém. */
export function Icon({ name }: { name: IconName }): ReactElement {
  return (
    <svg
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-icon={name}
      focusable="false"
    >
      {SHAPES[name]}
    </svg>
  );
}
