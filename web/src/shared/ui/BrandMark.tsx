import styles from './BrandMark.module.css';

const NAME = 'Cost Playground for AWS';

/** Um bloco com a sua cota embaixo, na grade de 16 (DESIGN.md, "Marca"). */
const SHAPE = 'M2 1h12v8H2zM2 11h2v1h8v-1h2v4h-2v-1H4v1H2z';

export interface BrandMarkProps {
  /** `full` é marca + nome; `mark` é só a marca, que então carrega o nome acessível. */
  variant?: 'full' | 'mark';
}

/** Marca do produto. Não é link nem título: quem usa decide o contexto e o respiro. */
export function BrandMark({ variant = 'full' }: BrandMarkProps) {
  const alone = variant === 'mark';
  return (
    <span className={styles.brand} translate="no">
      <svg
        className={styles.mark}
        viewBox="0 0 16 16"
        focusable="false"
        {...(alone ? { role: 'img', 'aria-label': NAME } : { 'aria-hidden': true })}
      >
        <path d={SHAPE} />
      </svg>
      {!alone && (
        <span>
          Cost Playground <span className={styles.suffix}>for AWS</span>
        </span>
      )}
    </span>
  );
}
