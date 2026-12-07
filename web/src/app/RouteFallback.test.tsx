import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { expectNoAxeViolations } from '../test/axe';
import { parseCss, readRepoFile } from '../test/css';
import { RouteFallback } from './RouteFallback';

it('anuncia o carregamento como status, sem violação de acessibilidade', async () => {
  const { container } = render(<RouteFallback />);
  expect(screen.getByRole('status')).toHaveTextContent('Carregando…');
  await expectNoAxeViolations(container);
});

it('só usa tokens: nenhum hex nem px literal, e nenhuma animação', () => {
  for (const decls of Object.values(
    parseCss(readRepoFile('web/src/app/RouteFallback.module.css')),
  )) {
    for (const value of Object.values(decls)) expect(value).not.toMatch(/#|\d\s*px\b/);
    expect(Object.keys(decls)).not.toContain('animation');
  }
});
