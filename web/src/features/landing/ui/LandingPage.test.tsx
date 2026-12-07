import { act, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { expectNoAxeViolations } from '../../../test/axe';
import { readRepoFile } from '../../../test/css';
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

  it('os dois CTAs são links para o playground', () => {
    open();
    const links = screen.getAllByRole('link', { name: 'Abrir o playground' });
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/playground', '/playground']);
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
});
