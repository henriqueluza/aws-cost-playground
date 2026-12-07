import { Floating } from './Floating';
import type { FloatingProps } from './Floating';

export type PopoverProps = FloatingProps;

/** Painel não modal ao lado do gatilho: abre por clique, Enter e Espaço; fecha por Esc, clique
 *  fora e perda de foco (Esc devolve o foco ao gatilho). Sem estado externo. A lógica fica em
 *  `Floating`, base que o `Menu` (Issue de continuação) reaproveita. */
export function Popover(props: PopoverProps) {
  return <Floating {...props} />;
}
