import type { ReactElement, ReactNode } from 'react';
import { Floating } from './Floating';
import type { FloatingAlign, FloatingTriggerProps } from './Floating';

export type PopoverProps = {
  /** Nome acessível do painel. Texto da interface, nunca HTML. */
  label: string;
  /** O botão que abre. Espalhe `props` nele; o nome acessível do botão é seu (`IconButton`). */
  trigger: (props: FloatingTriggerProps) => ReactElement;
  /** Conteúdo do painel (texto e links). O foco continua no gatilho; Tab entra no painel. */
  children: ReactNode;
  align?: FloatingAlign;
};

/** Painel não modal ao lado do gatilho: abre por clique, Enter e Espaço; fecha por Esc, clique
 *  fora e perda de foco (Esc devolve o foco ao gatilho). Sem estado externo. */
export function Popover(props: PopoverProps) {
  return <Floating role="dialog" {...props} />;
}
