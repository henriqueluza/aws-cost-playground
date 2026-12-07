import { Popover, type PopoverProps } from '../../../shared/ui';
import type { BlockType } from '../../pricing';
import { SERVICE_INFO } from '../model/serviceInfo';
import { Icon } from './CategoryIcon';
import styles from './InfoButton.module.css';

type Props = {
  type: BlockType;
  /** Nome do serviço, do contrato; compõe o nome acessível "Sobre <serviço>". */
  name: string;
  align?: PopoverProps['align'];
  /** Na paleta só o "i" do item atual entra no Tab; os outros se alcançam pelo mouse ou pelo item. */
  tabIndex?: 0 | -1;
};

/** Botão "i" com o texto fixo do serviço (`SERVICE_INFO`): o que faz e como usar. */
export function InfoButton({ type, name, align, tabIndex }: Props) {
  const info = SERVICE_INFO[type];
  const label = `Sobre ${name}`;
  return (
    <Popover
      label={label}
      align={align}
      trigger={(props) => (
        <button
          type="button"
          className={styles.trigger}
          aria-label={label}
          title={label}
          tabIndex={tabIndex}
          {...props}
        >
          <Icon name="info" />
        </button>
      )}
    >
      <div className={styles.body}>
        <section>
          <h3 className={styles.heading}>O que faz</h3>
          <p className={styles.text}>{info.what}</p>
        </section>
        <section>
          <h3 className={styles.heading}>Como usar</h3>
          <p className={styles.text}>{info.howToUse}</p>
        </section>
      </div>
    </Popover>
  );
}
