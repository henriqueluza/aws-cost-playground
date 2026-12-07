import styles from './BrandMark.module.css';

const NAME = 'Cost Playground for AWS';

/** Escada de custo: três blocos ligados por arestas que sobem em degraus, na grade de 16 (DESIGN.md, "Marca"). */
const SHAPE =
  'M1 11h4v4H1zM5 13h4v1H5zM8 10h1v3H8zM6 6h4v4H6zM10 8h4v1h-4zM13 5h1v3h-1zM11 1h4v4h-4z';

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
        <path d={SHAPE} fillRule="evenodd" />
      </svg>
      {!alone && (
        <span>
          Cost Playground <span className={styles.suffix}>for AWS</span>
        </span>
      )}
    </span>
  );
}
