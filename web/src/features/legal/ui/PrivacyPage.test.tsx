import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { expectNoAxeViolations } from '../../../test/axe';
import { privacyPolicy } from '../model/privacy';
import { PrivacyPage } from './PrivacyPage';

const renderPage = () =>
  render(
    <MemoryRouter>
      <PrivacyPage />
    </MemoryRouter>,
  );

const section = (container: HTMLElement, id: string): HTMLElement => {
  const el = container.querySelector<HTMLElement>(`section[aria-labelledby="${id}"]`);
  if (el === null) throw new Error(`seção ausente: ${id}`);
  return el;
};

describe('/privacidade', () => {
  it('mostra título, vigência de 18/12/2026 e um índice com todas as seções', () => {
    const { container } = renderPage();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Política de privacidade' }),
    ).toBeInTheDocument();
    expect(screen.getByText('18/12/2026')).toHaveAttribute('datetime', '2026-12-18');
    const toc = screen.getByRole('navigation', { name: 'Nesta página' });
    for (const s of privacyPolicy.sections) {
      expect(within(toc).getByRole('link', { name: s.heading })).toHaveAttribute(
        'href',
        `#${s.id}`,
      );
      expect(section(container, s.id)).toBeInTheDocument();
    }
  });

  it('traz os dados do responsável e o canal do encarregado', () => {
    const { container } = renderPage();
    const text = section(container, 'controlador').textContent;
    expect(text).toContain('Henrique Luza dos Santos');
    expect(text).toContain('henriqueluza@gmail.com');
    expect(text).toMatch(/Não há encarregado \(DPO\) indicado/);
    expect(text).toMatch(/Resolução CD\/ANPD nº 2\/2022/);
    expect(text).toMatch(/canal do encarregado é o e-mail acima/);
  });

  it('usa o nome do produto', () => {
    const { container } = renderPage();
    expect(container.textContent).toContain('Cost Playground for AWS');
  });

  it('pede para não incluir dado pessoal na descrição de carga', () => {
    const { container } = renderPage();
    expect(section(container, 'dados').textContent).toMatch(
      /Descrição de carga.*Não inclua dado pessoal ou sensível neste campo/,
    );
  });

  it('diz que a infraestrutura fica em us-east-2 (Ohio), fora do Brasil', () => {
    const { container } = renderPage();
    expect(section(container, 'transferencia').textContent).toMatch(
      /região us-east-2 da AWS \(Ohio, Estados Unidos\), fora do Brasil/,
    );
  });

  it('diz que as cópias de segurança guardam um dado apagado por até 35 dias', () => {
    const { container } = renderPage();
    const text = section(container, 'retencao').textContent;
    expect(text).toMatch(/período padrão de 35 dias/);
    expect(text).toMatch(/persistir nessas cópias por até 35 dias/);
    expect(text).toMatch(/Registros técnicos e de acesso: 7 dias/);
    expect(text).toMatch(/Contadores de uso: cerca de 35 dias/);
    expect(text).toMatch(/por cerca de 25 horas só o identificador/);
  });

  it('declara a Anthropic como operadora da estimativa e o que ela recebe', () => {
    const { container } = renderPage();
    const text = section(container, 'terceiros').textContent;
    expect(text).toContain('Amazon Web Services');
    expect(text).toMatch(/Usamos dois operadores/);
    expect(text).toMatch(/Anthropic \(Claude API\)/);
    expect(text).toMatch(/Recebe a descrição de carga, os tipos de bloco/);
    expect(text).toMatch(/O serviço não envia o seu e-mail nem o identificador da sua conta/);
    expect(container.textContent).not.toMatch(/desligad|provedor de IA/);
    expect(section(container, 'transferencia').textContent).toMatch(/processada pela Anthropic/);
    expect(section(container, 'finalidades').textContent).toMatch(
      /Gerar a estimativa automática de uso quando você a pede: execução do contrato de uso do serviço \(art\. 7º, V\)/,
    );
  });

  it('descreve o armazenamento do navegador sem cookies de terceiros', () => {
    const { container } = renderPage();
    const text = section(container, 'cookies').textContent;
    expect(text).toMatch(/Armazenamento local do navegador: guarda só a sua escolha de tema/);
    expect(text).toMatch(/Armazenamento da aba: guarda/);
    expect(text).toMatch(/rascunho do design/);
    expect(text).toMatch(/Sessão: depois do login, a sessão fica só na memória da página/);
    expect(text).toMatch(/nem de rastreamento de terceiros/);
  });

  it('explica os direitos do art. 18, a exclusão da conta e o prazo de resposta', () => {
    const { container } = renderPage();
    const text = section(container, 'direitos').textContent;
    expect(text).toMatch(/LGPD \(art\. 18\)/);
    expect(text).toMatch(/se opor a tratamento feito com base no legítimo interesse/);
    expect(text).toMatch(/Excluir conta na página Conta/);
    expect(text).toContain('henriqueluza@gmail.com');
    expect(text).toMatch(/ANPD/);
  });

  it('não deixa marcador entre colchetes nem rascunho, e passa na checagem de acessibilidade', async () => {
    const { container } = renderPage();
    expect(container.textContent).not.toContain('[');
    expect(container.textContent).not.toMatch(/rascunho da política|\bpendente\b/i);
    expect(container.querySelector('mark')).toBeNull();
    await expectNoAxeViolations(container);
  });
});
