import { SERVICE_ICONS } from '../../../shared/ui';
import { NO_COST_NOTE, SERVICE_GROUPS, STEPS } from '../model/content';
import styles from './Sections.module.css';

/** Etapas reais do produto, cada uma sob um trecho da mesma cota, em partes iguais. */
export function HowItWorks() {
  return (
    <section className={styles.section} aria-labelledby="como-funciona">
      <h2 id="como-funciona" className={styles.heading}>
        Como o número nasce
      </h2>
      <ol className={styles.steps}>
        {STEPS.map((step) => (
          <li key={step.title} className={styles.step}>
            <strong>{step.title}</strong>
            <p>{step.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Os 20 serviços, agrupados pelas oito categorias, todos do mesmo tamanho. */
export function ServicesCovered() {
  return (
    <section className={styles.section} aria-labelledby="servicos">
      <div className={styles.intro}>
        <h2 id="servicos" className={styles.heading}>
          Os 20 serviços cobertos
        </h2>
        <p className={styles.note}>{NO_COST_NOTE}</p>
      </div>
      <div className={styles.groups}>
        {SERVICE_GROUPS.map((group) => (
          <section key={group.category} aria-labelledby={`grupo-${group.category}`}>
            <h3 id={`grupo-${group.category}`} className={styles.groupTitle}>
              {group.title}
            </h3>
            <ul className={styles.services}>
              {group.services.map(({ type, name }) => (
                <li key={type} className={styles.service}>
                  {/* O nome está ao lado: o ícone é decorativo (alt vazio). Só o tamanho muda. */}
                  <img
                    src={SERVICE_ICONS[type]}
                    width={24}
                    height={24}
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
                  {name}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
}

/** O que a estimativa é e o que não é (PRD, F16). */
export function EstimateNotes() {
  return (
    <section className={styles.section} aria-labelledby="estimativa">
      <h2 id="estimativa" className={styles.heading}>
        O que a estimativa é, e o que não é
      </h2>
      <div className={styles.estimate}>
        <div className={styles.prose}>
          <p>
            É um valor mensal on-demand, separado em fixo e variável, calculado no seu navegador a
            partir de um catálogo com data, com free tier e mínimos de cobrança.
          </p>
          <p>
            Não é cotação nem fatura: não considera Savings Plans, instâncias reservadas, Spot ou
            descontos de contrato.
          </p>
        </div>
        <dl className={styles.facts}>
          <div>
            <dt>Regiões</dt>
            <dd>
              <span translate="no">us-east-1</span> ou <span translate="no">sa-east-1</span>, uma
              por design
            </dd>
          </div>
          <div>
            <dt>Valores</dt>
            <dd>Em dólar</dd>
          </div>
          <div>
            <dt>Interface</dt>
            <dd>Em português</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
