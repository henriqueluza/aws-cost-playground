import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';

const ORIGIN = new URL('../src/features/editor/ui/serviceIcons/origin.json', import.meta.url);

type Origin = {
  package: string;
  releaseDate: string;
  downloadedAt: string;
  url: string;
  sha256: string;
  files: Record<string, { path: string }>;
};

/** Texto do aviso de origem e termos; os termos são os registrados no DESIGN.md (#450). */
export function awsIconsNoticeText(origin: Origin): string {
  return [
    'Ícones de serviços: AWS Architecture Icons, da Amazon Web Services.',
    `Pacote ${origin.package} (publicado em ${origin.releaseDate}, baixado em ${origin.downloadedAt}).`,
    origin.url,
    `SHA-256 do pacote: ${origin.sha256}`,
    '',
    'Termos (https://aws.amazon.com/architecture/icons/): "We allow customers and partners to use',
    'these toolkits and assets to create architecture diagrams." O pacote não traz arquivo de',
    'licença. Uso das marcas: https://aws.amazon.com/trademark-guidelines/',
    '',
    'Os arquivos não foram alterados. Os nomes e ícones dos serviços são marcas da Amazon.com, Inc.',
    'ou de suas afiliadas. Este é um projeto independente: não é afiliado, patrocinado nem',
    'endossado pela Amazon Web Services.',
    '',
    'Arquivos (nome no site, sem o sufixo de hash: caminho no pacote):',
    ...Object.entries(origin.files).map(([file, from]) => `- ${file}: ${from.path}`),
    '',
  ].join('\n');
}

/**
 * Emite o aviso em `dist/assets/`, junto com os SVGs. Usa `name` (e não `fileName`) para levar
 * hash: `/assets/*` é servido com cache longo.
 */
export function awsIconsNotice(): Plugin {
  return {
    name: 'aws-icons-notice',
    generateBundle() {
      const origin = JSON.parse(readFileSync(ORIGIN, 'utf8')) as Origin;
      const source = awsIconsNoticeText(origin);
      this.emitFile({ type: 'asset', name: 'AWS-ICONS-NOTICE.txt', source });
    },
  };
}
