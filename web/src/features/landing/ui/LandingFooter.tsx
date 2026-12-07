import { Link } from 'react-router';
import { EDITOR_PATH } from '../../../shared/lib/routes';
import { BrandMark } from '../../../shared/ui';
import { NOT_AFFILIATED } from '../model/content';
import styles from './LandingFooter.module.css';

/** Rodapé: a marca construída grande, os links e o aviso de não afiliação. */
export function LandingFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.mark}>
        <BrandMark variant="mark" />
      </div>
      <div className={styles.body}>
        <nav aria-label="Rodapé">
          <ul className={styles.links}>
            <li>
              <Link to={EDITOR_PATH}>Abrir o playground</Link>
            </li>
            <li>
              <Link to="/privacidade">Privacidade</Link>
            </li>
            <li>
              <Link to="/termos">Termos</Link>
            </li>
          </ul>
        </nav>
        <p className={styles.notice}>{NOT_AFFILIATED}</p>
      </div>
    </footer>
  );
}
