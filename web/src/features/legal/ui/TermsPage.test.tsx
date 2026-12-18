import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { expectNoAxeViolations } from '../../../test/axe';
import { termsOfUse } from '../model/terms';
import { TermsPage } from './TermsPage';

const renderTerms = () =>
  render(
    <MemoryRouter initialEntries={['/termos']}>
      <TermsPage />
    </MemoryRouter>,
  );

const section = (container: HTMLElement, id: string) =>
  container.querySelector(`section[aria-labelledby="${id}"]`);

describe('/termos', () => {
  it('mostra título, vigência de 18/12/2026 e um índice com uma seção por item', () => {
    const { container } = renderTerms();
    expect(screen.getByRole('heading', { level: 1, name: 'Termos de uso' })).toBeInTheDocument();
    expect(screen.getByText('18/12/2026')).toHaveAttribute('datetime', '2026-12-18');
    const toc = screen.getByRole('navigation', { name: 'Nesta página' });
    for (const s of termsOfUse.sections) {
      expect(within(toc).getByRole('link', { name: s.heading })).toHaveAttribute(
        'href',
        `#${s.id}`,
      );
      expect(section(container, s.id)).toHaveTextContent(s.heading);
    }
  });

  it('declara a vigência, o responsável e a gratuidade na seção do serviço', () => {
    const { container } = renderTerms();
    const text = section(container, 'servico');
    expect(text).toHaveTextContent('Estes termos valem a partir de 18/12/2026');
    expect(text).toHaveTextContent('Henrique Luza dos Santos (henriqueluza@gmail.com)');
    expect(text).toHaveTextContent('O serviço é gratuito. Não há cobrança');
  });

  it('lista os limites que conferem com o código', () => {
    const { container } = renderTerms();
    const limits = section(container, 'uso-aceitavel');
    for (const needle of [
      '5 por dia por conta e 30 por dia no total',
      'até 10 por conta',
      'até 100 blocos',
      'até 2.000 caracteres',
    ]) {
      expect(limits).toHaveTextContent(needle);
    }
    expect(limits).toHaveTextContent('Estimativas de carga por IA: 5 por dia por conta');
    expect(limits).not.toHaveTextContent('20 por dia');
    expect(limits).not.toHaveTextContent('até 50');
  });

  it('elege o foro de Brasília com a ressalva do CDC', () => {
    const { container } = renderTerms();
    const foro = section(container, 'lei-e-foro');
    expect(foro).toHaveTextContent('foro de Brasília, Distrito Federal');
    expect(foro).toHaveTextContent('Código de Defesa do Consumidor');
    expect(foro).toHaveTextContent('foro do seu próprio domicílio');
  });

  it('diz que o cadastro está fechado e que a exclusão apaga os dados', () => {
    const { container } = renderTerms();
    expect(section(container, 'conta')).toHaveTextContent('O cadastro está fechado');
    expect(section(container, 'conta')).toHaveTextContent(
      'A exclusão apaga os seus designs salvos',
    );
    expect(section(container, 'conta')).toHaveTextContent('por cerca de 35 dias');
  });

  it('mantém o aviso de estimativa e a ausência de vínculo com a AWS', () => {
    const { container } = renderTerms();
    expect(section(container, 'estimativa')).toHaveTextContent(
      'uma estimativa, não uma cotação oficial',
    );
    expect(section(container, 'afiliacao')).toHaveTextContent(
      'não é afiliado, patrocinado nem endossado pela Amazon Web Services',
    );
  });

  it('diz que a estimativa por IA usa a Anthropic e o que é enviado', () => {
    const { container } = renderTerms();
    const ia = section(container, 'descricao-de-carga');
    expect(ia).toHaveTextContent('usa a Claude API, da Anthropic');
    expect(ia).toHaveTextContent('são enviados à Anthropic');
    expect(ia).toHaveTextContent('Não escreva dado pessoal ou sensível na descrição de carga');
    expect(container.textContent).not.toMatch(/desligad|provedor de IA/);
  });

  it('não tem marcador entre colchetes nem rascunho, e usa o nome do produto', async () => {
    const { container } = renderTerms();
    expect(container.textContent).not.toMatch(/\[[^\]]*\]|rascunho/i);
    expect(container.textContent).toContain('Cost Playground for AWS');
    expect(container.textContent).not.toMatch(/finalizad/);
    expect(container.querySelector('mark')).toBeNull();
    await expectNoAxeViolations(container);
  });
});
