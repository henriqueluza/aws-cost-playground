import type { ReactElement } from 'react';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { expectNoAxeViolations } from '../../../test/axe';
import type { LegalDocument } from '../model/document';
import { LegalPage } from './LegalPage';
import { PrivacyPage } from './PrivacyPage';
import { TermsPage } from './TermsPage';

const doc: LegalDocument = {
  title: 'Documento de teste',
  effective: '2026-12-08',
  lead: 'Apresentação do documento.',
  sections: [
    { id: 'um', heading: 'Primeira', blocks: [{ kind: 'p', text: 'Parágrafo <b>sem html</b>.' }] },
    {
      id: 'dois',
      heading: 'Segunda',
      blocks: [
        { kind: 'ul', items: ['item a', 'item b'] },
        { kind: 'dl', items: [{ term: 'Termo', text: 'Explicação.' }] },
      ],
    },
  ],
};

const renderUi = (ui: ReactElement) => render(<MemoryRouter>{ui}</MemoryRouter>);
const renderDoc = (d: LegalDocument) => renderUi(<LegalPage doc={d} />);

describe('LegalPage', () => {
  it('mostra título, vigência, índice com âncoras e as seções do documento', () => {
    const { container } = renderDoc(doc);
    expect(screen.getByRole('heading', { level: 1, name: doc.title })).toBeInTheDocument();
    expect(screen.getByText('08/12/2026')).toHaveAttribute('datetime', '2026-12-08');
    const toc = screen.getByRole('navigation', { name: 'Nesta página' });
    for (const s of doc.sections) {
      expect(within(toc).getByRole('link', { name: s.heading })).toHaveAttribute(
        'href',
        `#${s.id}`,
      );
      expect(
        container.querySelector(`section[aria-labelledby="${s.id}"] h2#${s.id}`),
      ).toHaveTextContent(s.heading);
    }
    const second = container.querySelector('section[aria-labelledby="dois"]');
    expect(within(second as HTMLElement).getAllByRole('listitem')).toHaveLength(2);
    expect(second).toHaveTextContent('Termo');
  });

  it('renderiza o texto como texto, nunca como HTML', () => {
    const { container } = renderDoc(doc);
    expect(container.querySelector('b')).toBeNull();
    expect(container).toHaveTextContent('Parágrafo <b>sem html</b>.');
  });

  it('não muda o título da aba: ele é do seo.js', () => {
    document.title = 'Termos de uso | Cost Playground for AWS';
    const { unmount } = renderDoc(doc);
    expect(document.title).toBe('Termos de uso | Cost Playground for AWS');
    unmount();
    expect(document.title).toBe('Termos de uso | Cost Playground for AWS');
  });

  it('tem links legais no rodapé e nenhuma violação de acessibilidade', async () => {
    const { container } = renderDoc(doc);
    const legal = screen.getByRole('navigation', { name: 'Informações legais' });
    expect(within(legal).getByRole('link', { name: 'Termos de uso' })).toHaveAttribute(
      'href',
      '/termos',
    );
    await expectNoAxeViolations(container);
  });
});

describe.each([
  ['/privacidade', PrivacyPage, 'Política de privacidade'],
  ['/termos', TermsPage, 'Termos de uso'],
])('%s com documento mínimo', (_path, Page, title) => {
  it('mostra título, vigência e aviso de texto em finalização, sem índice, marcador nem rascunho', async () => {
    const { container } = renderUi(<Page />);
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getByText('08/12/2026')).toBeInTheDocument();
    expect(screen.getByText(/está sendo finalizado/)).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Nesta página' })).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    expect(container.querySelector('mark')).toBeNull();
    expect(container.textContent).not.toMatch(/\[[^\]]+\]|rascunho/i);
    await expectNoAxeViolations(container);
  });
});
