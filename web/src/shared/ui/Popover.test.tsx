import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { expectNoAxeViolations } from '../../test/axe';
import { parseCss, readRepoFile } from '../../test/css';
import { place } from './Floating';
import { IconButton, Popover } from './index';

const css = () => parseCss(readRepoFile('web/src/shared/ui/Floating.module.css'));
const trigger = () => screen.getByRole('button', { name: 'Sobre o serviço' });
const panel = () => screen.queryByRole('dialog', { name: 'Sobre' });
afterEach(() => vi.restoreAllMocks());

function setup() {
  const onKeyDown = vi.fn();
  render(
    <div onKeyDown={onKeyDown}>
      <button type="button">Fora</button>
      <Popover
        label="Sobre"
        trigger={(props) => (
          <IconButton aria-label="Sobre o serviço" {...props}>
            i
          </IconButton>
        )}
      >
        <p>Primeiro parágrafo.</p>
        <a href="/docs">Saiba mais</a>
      </Popover>
    </div>,
  );
  return { user: userEvent.setup(), onKeyDown };
}

describe('Popover', () => {
  it('abre por clique, Enter e Espaço, com aria-expanded e aria-controls', async () => {
    const { user } = setup();
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(trigger()).not.toHaveAttribute('aria-controls');
    expect(trigger()).toHaveAttribute('aria-haspopup', 'dialog');
    await user.click(trigger());
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(trigger()).toHaveAttribute('aria-controls', panel()?.id);
    expect(panel()).not.toHaveAttribute('aria-modal');
    await user.click(trigger());
    expect(panel()).toBeNull();
    trigger().focus();
    for (const key of ['{Enter}', ' ']) {
      await user.keyboard(key);
      expect(panel()).not.toBeNull();
      await user.keyboard(key);
      expect(panel()).toBeNull();
    }
  });

  it('Esc fecha e devolve o foco ao gatilho, também de dentro do painel', async () => {
    const { user } = setup();
    await user.click(trigger());
    await user.keyboard('{Escape}');
    expect(panel()).toBeNull();
    await user.click(trigger());
    await user.tab();
    expect(screen.getByRole('link', { name: 'Saiba mais' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(panel()).toBeNull();
    expect(trigger()).toHaveFocus();
  });

  it('fecha com clique fora e com a perda de foco, sem roubar o foco', async () => {
    const { user } = setup();
    await user.click(trigger());
    await user.click(screen.getByRole('button', { name: 'Fora' }));
    expect(panel()).toBeNull();
    expect(screen.getByRole('button', { name: 'Fora' })).toHaveFocus();
    await user.click(trigger());
    await user.click(screen.getByText('Primeiro parágrafo.'));
    expect(panel()).not.toBeNull(); // clicar no próprio painel não fecha
    await user.tab({ shift: true }); // do painel de volta ao gatilho
    expect(panel()).not.toBeNull();
    await user.tab({ shift: true }); // do gatilho para "Fora"
    expect(panel()).toBeNull();
  });

  it('Backspace e Delete dentro do painel não chegam ao canvas', async () => {
    const { user, onKeyDown } = setup();
    // O vazamento real é o evento nativo chegando ao `document`, onde o React Flow escuta.
    const atDocument = vi.fn();
    document.addEventListener('keydown', atDocument);
    onTestFinished(() => document.removeEventListener('keydown', atDocument));
    await user.click(trigger());
    await user.tab();
    const link = screen.getByRole('link', { name: 'Saiba mais' });
    expect(link).toHaveFocus();
    onKeyDown.mockClear(); // o Tab que levou o foco ao painel passa pelo ancestral
    atDocument.mockClear();
    await user.keyboard('{Backspace}{Delete}');
    expect(onKeyDown).not.toHaveBeenCalled();
    expect(atDocument).not.toHaveBeenCalled();
    expect(panel()).not.toBeNull();

    // Controle positivo: a mesma tecla fora do painel (no gatilho) chega aos dois.
    trigger().focus();
    await user.keyboard('{Backspace}');
    expect(onKeyDown).toHaveBeenCalledOnce();
    expect(atDocument).toHaveBeenCalledOnce();
  });

  it('não tem violações de axe, aberto', async () => {
    const { user } = setup();
    await user.click(trigger());
    await expectNoAxeViolations(document.body);
  });

  it('o painel é absoluto, sem estilo inline, e só usa tokens, nos dois temas', async () => {
    const { user } = setup();
    await user.click(trigger());
    expect(panel()).not.toHaveAttribute('style');
    expect(css()['.panel']).toMatchObject({
      position: 'absolute',
      'box-shadow': 'var(--shadow-float)',
      'border-radius': 'var(--radius-card)',
    });
    expect(css()[":global(:root[data-theme='dark']) .panel"]).toMatchObject({
      'background-color': 'var(--raised)',
    });
    expect(css()['@media (prefers-reduced-motion: reduce) .panel']).toMatchObject({
      animation: 'none',
    });
    expect(css()['.panel a']).toMatchObject({ color: 'var(--accent)' });
    expect(css()['.panel > :first-child']).toMatchObject({ 'margin-block-start': '0' });
    expect(css()['.panel > :last-child']).toMatchObject({ 'margin-block-end': '0' });
    for (const decls of Object.values(css())) {
      for (const value of Object.values(decls)) expect(value).not.toMatch(/#|\d\s*px\b/);
    }
  });

  it('vira para cima e para a direita quando o gatilho está no canto da tela', () => {
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(300);
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(200);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      left: window.innerWidth - 20,
      right: window.innerWidth + 12,
      top: window.innerHeight - 40,
      bottom: window.innerHeight - 8,
    } as DOMRect);
    setup();
    fireEvent.click(trigger());
    expect(panel()).toHaveAttribute('data-side', 'top');
    expect(panel()).toHaveAttribute('data-align', 'end');
  });
});

describe('place', () => {
  const rect = (left: number, top: number, w = 32, h = 32) =>
    ({ left, top, right: left + w, bottom: top + h }) as DOMRect;
  const view = { width: 1000, height: 800 };
  const size = { width: 300, height: 200 };

  it('abre embaixo e alinhado ao início quando cabe', () => {
    expect(place(rect(100, 100), size, view, 'start')).toEqual({ side: 'bottom', align: 'start' });
  });

  it('alinha à direita quando falta espaço à direita', () => {
    expect(place(rect(900, 100), size, view, 'start').align).toBe('end');
  });

  it('vira para cima quando falta espaço embaixo e há mais em cima', () => {
    expect(place(rect(100, 700), size, view, 'start').side).toBe('top');
  });

  it('fica embaixo se não cabe em nenhum lado e embaixo tem mais espaço', () => {
    expect(place(rect(100, 10), { width: 300, height: 790 }, view, 'start').side).toBe('bottom');
  });

  it('mantém o alinhamento pedido quando nenhum lado cabe', () => {
    expect(place(rect(800, 100), { width: 1100, height: 10 }, view, 'start').align).toBe('start');
  });
});
