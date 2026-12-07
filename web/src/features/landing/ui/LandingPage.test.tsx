import { act, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { expectNoAxeViolations } from '../../../test/axe';
import { readRepoFile } from '../../../test/css';
import { BLOCK_TYPES } from '../../pricing';
import { NOT_AFFILIATED } from '../model/content';
import { LandingPage } from './LandingPage';

function open() {
  const element = <LandingPage account={<button type="button">Entrar</button>} />;
  render(<RouterProvider router={createMemoryRouter([{ path: '/', element }])} />);
}

afterEach(() => {
  delete document.documentElement.dataset.theme;
  localStorage.clear();
});

describe('LandingPage', () => {
  it('tem a marca, o tema, "Entrar" e o CTA no cabeçalho', () => {
    open();
    const header = screen.getByRole('banner');
    expect(header).toHaveTextContent('Cost Playground for AWS');
    expect(header).toContainElement(screen.getByRole('button', { name: /^Usar tema/ }));
    expect(header).toContainElement(screen.getByRole('button', { name: 'Entrar' }));
  });

  it('os CTAs do cabeçalho, do hero e do rodapé são links para o playground', () => {
    open();
    const links = screen.getAllByRole('link', { name: 'Abrir o playground' });
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/playground',
      '/playground',
      '/playground',
    ]);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Cada bloco AWS com o custo estimado',
    );
  });

  it.each(['light', 'dark'])('sem violação de acessibilidade no tema %s', async (theme) => {
    document.documentElement.dataset.theme = theme;
    open();
    await expectNoAxeViolations(document.body);
  });

  it('para a animação de entrada com prefers-reduced-motion', () => {
    const css = readRepoFile('web/src/features/landing/ui/LandingPage.module.css');
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*{[^@]*animation: none/);
  });

  it('mostra a captura do produto no tema em vigor', async () => {
    document.documentElement.dataset.theme = 'light';
    open();
    const capture = () => screen.getByRole('img', { name: /^Captura do playground/ });
    expect(capture().getAttribute('src')).toContain('narrow-light');
    act(() => screen.getByRole('button', { name: 'Usar tema escuro' }).click());
    await waitFor(() => expect(capture().getAttribute('src')).toContain('narrow-dark'));
  });

  it('lista os 20 serviços, em oito categorias, com o ícone como arquivo', () => {
    open();
    const services = screen.getByRole('heading', { level: 2, name: 'Os 20 serviços cobertos' });
    expect(services).toBeVisible();
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(8);
    const icons = Array.from(document.querySelectorAll<HTMLImageElement>('li img'));
    expect(icons).toHaveLength(BLOCK_TYPES.length);
    for (const icon of icons) {
      expect(icon.getAttribute('src')).toMatch(/\.svg$/);
      expect(icon.getAttribute('src')).not.toMatch(/^data:/);
      expect(icon).toHaveAttribute('width', '24');
      expect(icon).toHaveAttribute('height', '24');
      expect(icon).toHaveAttribute('loading', 'lazy');
      expect(icon).toHaveAttribute('alt', '');
    }
    expect(screen.getByText(/IAM, CloudFormation e ECS não têm custo próprio/)).toBeVisible();
  });

  it('explica como funciona em quatro etapas e tem um h2 por seção', () => {
    open();
    expect(document.querySelectorAll('ol > li')).toHaveLength(4);
    const h2 = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(h2).toEqual([
      'Como o número nasce',
      'Os 20 serviços cobertos',
      'O que a estimativa é, e o que não é',
    ]);
  });

  it('diz que a estimativa vem do catálogo público, com a data no carimbo', () => {
    open();
    expect(screen.getByText(/catálogo público de preços da AWS/)).toBeVisible();
    expect(screen.getByText(/A data do catálogo está no carimbo/)).toBeVisible();
    expect(screen.getByText(/Não é cotação nem fatura/)).toBeVisible();
  });

  it('não inventa depoimento, cliente nem métrica', () => {
    open();
    expect(document.querySelector('blockquote')).toBeNull();
    expect(document.body.textContent).not.toMatch(/depoiment|clientes|\d+\s?%|\d+\+? usuários/i);
  });

  it('o rodapé tem Privacidade, Termos e o aviso de não afiliação do DESIGN.md', () => {
    open();
    const footer = screen.getByRole('contentinfo');
    const href = (name: string) => within(footer).getByRole('link', { name }).getAttribute('href');
    expect(href('Privacidade')).toBe('/privacidade');
    expect(href('Termos')).toBe('/termos');
    expect(footer).toHaveTextContent(NOT_AFFILIATED);
    expect(readRepoFile('DESIGN.md')).toContain(`> ${NOT_AFFILIATED}`);
  });
});
