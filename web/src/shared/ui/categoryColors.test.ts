import { describe, expect, it } from 'vitest';
import { parseCss, readRepoFile } from '../../test/css';

const CATEGORIES = [
  'compute',
  'storage',
  'database',
  'networking',
  'integration',
  'security',
  'management',
  'devtools',
];

const tokens = parseCss(readRepoFile('web/src/shared/ui/tokens.css'));
const light = tokens[':root'] ?? {};
const THEMES = {
  claro: light,
  escuro: { ...light, ...tokens[":root[data-theme='dark']"] },
};

function luminance(hex: string): number {
  expect(hex).toMatch(/^#[0-9a-f]{6}$/);
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(a: string, b: string): number {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high! + 0.05) / (low! + 0.05);
}

describe.each(Object.entries(THEMES))('cores de categoria no tema %s', (_, theme) => {
  const token = (name: string) => theme[`--${name}`] ?? '';

  it.each(CATEGORIES)('%s: texto 4,5:1 sobre o bloco e borda ou ícone 3:1', (category) => {
    const tint = token(`cat-${category}-tint`);
    for (const text of ['text', 'muted', 'faint']) {
      expect(contrast(token(text), tint), `--${text}`).toBeGreaterThanOrEqual(4.5);
    }
    const ink = token(`cat-${category}-ink`);
    for (const background of [tint, token('surface'), token('ground'), token('active')]) {
      expect(contrast(ink, background), background).toBeGreaterThanOrEqual(3);
    }
  });
});
