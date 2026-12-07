import { Link } from 'react-router';
import { LegalLinks } from '../../../shared/ui';
import type { LegalBlock, LegalDocument } from '../model/document';
import styles from './LegalPage.module.css';

const SITE = 'Cost Playground for AWS';

/** `2026-12-08` vira `08/12/2026`, sem passar por `Date` (fuso). */
const formatDate = (iso: string): string => iso.split('-').reverse().join('/');

function Block({ block }: { block: LegalBlock }) {
  switch (block.kind) {
    case 'p':
      return <p>{block.text}</p>;
    case 'ul':
      return (
        <ul>
          {block.items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      );
    case 'dl':
      return (
        <dl className={styles.defs}>
          {block.items.map((item, i) => (
            <div key={i}>
              <dt>{item.term}</dt>
              <dd>{item.text}</dd>
            </div>
          ))}
        </dl>
      );
  }
}

/**
 * Página de texto longo (DESIGN.md, "Read"): folha com medida de 68ch, índice e seções com âncora.
 * Não mexe em `document.title`: o de cada rota vem de `tooling/seo.ts` e `public/seo.js`.
 */
export function LegalPage({ doc }: { doc: LegalDocument }) {
  return (
    <div className={styles.frame}>
      <header className={styles.top}>
        <Link to="/" className={styles.brand}>
          {SITE}
        </Link>
      </header>
      <main className={styles.sheet}>
        <article className={styles.article}>
          <h1 className={styles.title}>{doc.title}</h1>
          <p className={styles.effective}>
            Vigência a partir de <time dateTime={doc.effective}>{formatDate(doc.effective)}</time>
          </p>
          <p className={styles.lead}>{doc.lead}</p>
          {doc.sections.length > 0 && (
            <nav aria-label="Nesta página" className={styles.toc}>
              <h2 className={styles.tocTitle}>Nesta página</h2>
              <ol>
                {doc.sections.map((s) => (
                  <li key={s.id}>
                    <a href={`#${s.id}`}>{s.heading}</a>
                  </li>
                ))}
              </ol>
            </nav>
          )}
          {doc.sections.map((s) => (
            <section key={s.id} aria-labelledby={s.id} className={styles.section}>
              <h2 id={s.id}>{s.heading}</h2>
              {s.blocks.map((b, i) => (
                <Block key={i} block={b} />
              ))}
            </section>
          ))}
        </article>
      </main>
      <footer className={styles.bottom}>
        <LegalLinks />
      </footer>
    </div>
  );
}
