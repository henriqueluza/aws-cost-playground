import type { ReactElement } from 'react';
import type { BlockType } from '../../../pricing';
import { SERVICE_ICONS } from '../../../../shared/ui';
import styles from './ServiceIcon.module.css';

/** Ícone oficial do serviço, decorativo: o nome acessível vem do elemento que o contém. */
export function ServiceIcon({ type }: { type: BlockType }): ReactElement {
  return <img className={styles.icon} src={SERVICE_ICONS[type]} alt="" draggable={false} />;
}
