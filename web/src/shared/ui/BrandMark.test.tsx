import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { expectNoAxeViolations } from '../../test/axe';
import { parseCss, readRepoFile } from '../../test/css';
import { BrandMark } from './BrandMark';

const NAME = 'Cost Playground for AWS';
// Escada de custo (#508): o mesmo desenho no componente e no favicon.
const LADDER =
  'M1 11h4v4H1zM5 13h4v1H5zM8 10h1v3H8zM6 6h4v4H6zM10 8h4v1h-4zM13 5h1v3h-1zM11 1h4v4h-4z';
// A marca anterior (bloco com a cota): não pode voltar.
const OLD_SHAPES = ['M2 1h12v8H2z', 'M2 2h12v7H2z'];
const FIXED_COLOR = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch)\(/i;

describe('BrandMark', () => {
  it('por padrão mostra marca e nome, com a marca fora da árvore acessível', () => {
    const { container } = render(
      <a href="/">
        <BrandMark />
      </a>,
    );
    expect(screen.getByRole('link', { name: NAME })).toBeVisible();
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('só marca: o SVG carrega o nome e nenhum texto aparece', () => {
    const { container } = render(<BrandMark variant="mark" />);
    expect(screen.getByRole('img', { name: NAME })).toBeInTheDocument();
    expect(container.textContent).toBe('');
  });

  it.each(['full', 'mark'] as const)('variante %s não tem violações no axe', async (variant) => {
    const { container } = render(<BrandMark variant={variant} />);
    await expectNoAxeViolations(container);
  });

  it('é só uma forma de retas, sem imagem externa: nada de smile nem ícone da AWS', () => {
    const { container } = render(<BrandMark variant="mark" />);
    const favicon = readRepoFile('web/public/favicon.svg');
    const shapes = [
      container.querySelector('path')?.getAttribute('d'),
      / d="([^"]+)"/.exec(favicon)?.[1],
    ];
    // Sem comandos de curva ou arco (C, S, Q, T, A): o "smile" é um arco.
    for (const d of shapes) expect(d).toMatch(/^[MHVLZmhvlz0-9 -]+$/);
    expect(container.querySelector('image, use')).toBeNull();
    expect(favicon).not.toMatch(/<image|<use|href=/);
  });

  it('usa a escada de custo, no componente e no favicon, e a marca antiga não volta', () => {
    const { container } = render(<BrandMark variant="mark" />);
    const path = container.querySelector('path');
    const favicon = readRepoFile('web/public/favicon.svg');
    expect(path?.getAttribute('d')).toBe(LADDER);
    expect(path).toHaveAttribute('fill-rule', 'evenodd');
    expect(favicon).toContain(` d="${LADDER}"`);
    expect(favicon).toContain('fill-rule="evenodd"');
    for (const old of OLD_SHAPES) {
      expect(path?.getAttribute('d')).not.toContain(old);
      expect(favicon).not.toContain(old);
    }
  });

  it('não fixa cor: nem no SVG, nem no CSS fora dos tokens', () => {
    const { container } = render(<BrandMark />);
    expect(container.querySelector('[fill], [stroke], [style]')).toBeNull();
    const css = parseCss(readRepoFile('web/src/shared/ui/BrandMark.module.css'));
    const decls = Object.values(css).flatMap((rule) => Object.entries(rule));
    for (const [prop, value] of decls) {
      expect(value).not.toMatch(FIXED_COLOR);
      if (prop === 'color') expect(value).toMatch(/^var\(--/);
      if (prop === 'fill') expect(value).toBe('currentColor');
    }
    expect(css['.brand']).toMatchObject({ color: 'var(--text)' });
  });
});

describe('favicon.svg', () => {
  const svg = () => readRepoFile('web/public/favicon.svg');

  it('usa a grade de 16 em pixels inteiros, para ficar nítido em 16px', () => {
    expect(svg()).toContain('viewBox="0 0 16 16"');
    expect(svg().replace(/#[0-9a-f]{6}|http\S+/gi, '')).not.toMatch(/\d\.\d/);
  });

  it('só usa a tinta e o papel do tema claro (DESIGN.md), sem outra cor', () => {
    const light = parseCss(readRepoFile('web/src/shared/ui/tokens.css'))[':root'];
    expect(svg().match(/#[0-9a-f]{3,8}\b/gi)).toEqual([light?.['--text'], light?.['--ground']]);
  });
});
