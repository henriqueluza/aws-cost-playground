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

/** Hex do fundo dos ícones no pacote oficial (`Icon-package_07312026`). */
const OFFICIAL: Record<string, string> = {
  compute: '#ed7100',
  storage: '#7aa116',
  database: '#c925d1',
  networking: '#8c4fff',
  integration: '#e7157b',
  security: '#dd344c',
  management: '#e7157b',
  devtools: '#c925d1',
};

/** Matiz HSL em graus. */
function hue(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const radians = Math.atan2(Math.sqrt(3) * (g - b), 2 * r - g - b);
  return ((radians * 180) / Math.PI + 360) % 360;
}

describe.each(Object.entries(THEMES))('alinhamento ao pacote oficial no tema %s', (_, theme) => {
  it.each(CATEGORIES)('%s: a cor forte mantém o matiz do ícone', (category) => {
    const difference = Math.abs(
      hue(theme[`--cat-${category}-ink`] ?? '') - hue(OFFICIAL[category]!),
    );
    expect(Math.min(difference, 360 - difference)).toBeLessThanOrEqual(3);
  });
});
