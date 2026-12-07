import { readFileSync } from 'node:fs';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ServiceIcon } from './ServiceIcon';
import { SERVICE_ICONS } from '../../../../shared/ui';

describe('ServiceIcon', () => {
  it('mostra o ícone do serviço como imagem decorativa', () => {
    const { container, queryByRole } = render(<ServiceIcon type="aws.lambda" />);
    const img = container.querySelector('img');
    expect(img?.getAttribute('src')).toBe(SERVICE_ICONS['aws.lambda']);
    expect(img?.getAttribute('alt')).toBe('');
    expect(img?.getAttribute('draggable')).toBe('false');
    expect(queryByRole('img')).toBeNull();
  });

  it('tira o tamanho do token do ladrilho', () => {
    const css = readFileSync('src/features/editor/ui/serviceIcons/ServiceIcon.module.css', 'utf8');
    expect(css).toMatch(/width: var\(--tile-node\);\s*height: var\(--tile-node\);/);
  });
});
