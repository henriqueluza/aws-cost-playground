import styles from './RouteFallback.module.css';

/** O que a pessoa vê enquanto o chunk da rota baixa: texto simples, anunciado como status. */
export function RouteFallback() {
  return (
    <p role="status" className={styles.fallback}>
      Carregando…
    </p>
  );
}
