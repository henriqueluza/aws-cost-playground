import { SERVICE_ICONS } from '../../../shared/ui';
import { NO_COST_NOTE, SERVICE_GROUPS } from '../model/content';
import styles from './Sections.module.css';

/** Os 20 serviços, agrupados pelas oito categorias, todos do mesmo tamanho. */
export function ServicesCovered() {
  return (
    <section className={styles.section} aria-labelledby="servicos">
      <h2 id="servicos" className={styles.heading}>
        Os 20 serviços cobertos
      </h2>
      <p className={styles.note}>{NO_COST_NOTE}</p>
      <div className={styles.groups}>
        {SERVICE_GROUPS.map((group) => (
          <div key={group.category}>
            <h3 className={styles.groupTitle}>{group.title}</h3>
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
          </div>
        ))}
      </div>
    </section>
  );
}
