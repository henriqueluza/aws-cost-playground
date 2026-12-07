import type { ReactNode } from 'react';
import { EDITOR_PATH } from '../../../shared/lib/routes';
import { BrandMark, ButtonLink, ThemeToggle, useTheme } from '../../../shared/ui';
import narrowDark from './captures/narrow-dark.webp';
import narrowLight from './captures/narrow-light.webp';
import wideDark from './captures/wide-dark.webp';
import wideLight from './captures/wide-light.webp';
import { LandingFooter } from './LandingFooter';
import { EstimateNotes, HowItWorks, ServicesCovered } from './Sections';
import styles from './LandingPage.module.css';

/** Capturas reais do `/playground` (template de 20 blocos), uma por tema e por largura. */
const CAPTURES = {
  light: { wide: wideLight, narrow: narrowLight },
  dark: { wide: wideDark, narrow: narrowDark },
};

const CTA = 'Abrir o playground';

export interface LandingPageProps {
  /** Entrada na conta, composta pelo app: a landing não conhece a sessão. */
  account: ReactNode;
}

export function LandingPage({ account }: LandingPageProps) {
  const capture = CAPTURES[useTheme()];
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <BrandMark />
        <div className={styles.actions}>
          <ThemeToggle />
          {account}
          <ButtonLink to={EDITOR_PATH}>{CTA}</ButtonLink>
        </div>
      </header>
      <main>
        <section className={styles.hero} aria-labelledby="titulo">
          <div className={styles.pitch}>
            <h1 id="titulo" className={styles.title}>
              Cada bloco AWS com o custo estimado
            </h1>
            <p className={styles.lead}>
              Monte a arquitetura num canvas e veja o custo mensal de cada bloco e de cada conexão
              cobrada, calculado de preços públicos da AWS. Sem conta.
            </p>
            <p className={styles.small}>A edição precisa de uma tela maior.</p>
            <ButtonLink to={EDITOR_PATH} variant="primary">
              {CTA}
            </ButtonLink>
          </div>
          <figure className={styles.figure}>
            <picture>
              <source media="(min-width: 640px)" srcSet={capture.wide} width={1890} height={1116} />
              <img
                className={styles.capture}
                src={capture.narrow}
                width={332}
                height={340}
                alt="Captura do playground: o custo mensal estimado de cada bloco e o total."
                fetchPriority="high"
              />
            </picture>
            {/* A cota da marca, medindo a captura. */}
            <figcaption className={styles.dimension}>
              Estimativa on-demand, não é cotação oficial. A data dos preços está no carimbo.
            </figcaption>
          </figure>
        </section>
        <HowItWorks />
        <ServicesCovered />
        <EstimateNotes />
      </main>
      <LandingFooter />
    </div>
  );
}
