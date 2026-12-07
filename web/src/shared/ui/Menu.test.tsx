import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { expectNoAxeViolations } from '../../test/axe';
import { parseCss, readRepoFile } from '../../test/css';
import { Button, Menu, MenuItem, MenuLink } from './index';
import { isSafeHref } from './Menu';

const css = () => parseCss(readRepoFile('web/src/shared/ui/Menu.module.css'));
const trigger = () => screen.getByRole('button', { name: 'Arquivo' });
const menu = () => screen.queryByRole('menu', { name: 'Arquivo' });
const item = (name: string) => screen.getByRole('menuitem', { name });

function setup() {
  const onNew = vi.fn();
  const onOpen = vi.fn();
  const onKeyDown = vi.fn();
  render(
    <main onKeyDown={onKeyDown}>
      <button type="button">Fora</button>
      <Menu
        label="Arquivo"
        trigger={(props) => (
          <Button variant="secondary" {...props}>
            Arquivo
          </Button>
        )}
      >
        <MenuItem onClick={onNew}>Novo design</MenuItem>
        <MenuItem onClick={onOpen}>Abrir arquivo</MenuItem>
        <MenuLink href="/conta">Conta</MenuLink>
      </Menu>
    </main>,
  );
  return { user: userEvent.setup(), onNew, onOpen, onKeyDown };
}

describe('Menu', () => {
  it('é um role=menu com itens menuitem, e o gatilho o anuncia', async () => {
    const { user } = setup();
    expect(trigger()).toHaveAttribute('aria-haspopup', 'menu');
    await user.click(trigger());
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(trigger()).toHaveAttribute('aria-controls', menu()?.id);
    expect(screen.getAllByRole('menuitem')).toHaveLength(3);
    expect(screen.getByRole('menuitem', { name: 'Conta' })).toHaveAttribute('href', '/conta');
  });

  it('abre no primeiro item (clique, Enter, Espaço, ArrowDown) ou no último (ArrowUp)', async () => {
    const { user } = setup();
    await user.click(trigger());
    expect(item('Novo design')).toHaveFocus();
    for (const key of ['{Enter}', ' ', '{ArrowDown}', '{ArrowUp}']) {
      await user.keyboard('{Escape}');
      expect(trigger()).toHaveFocus();
      await user.keyboard(key);
      expect(item(key === '{ArrowUp}' ? 'Conta' : 'Novo design')).toHaveFocus();
    }
  });

  it('setas são circulares; Home e End vão às pontas', async () => {
    const { user } = setup();
    await user.click(trigger());
    await user.keyboard('{ArrowDown}');
    expect(item('Abrir arquivo')).toHaveFocus();
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(item('Novo design')).toHaveFocus(); // do último volta ao primeiro
    await user.keyboard('{ArrowUp}');
    expect(item('Conta')).toHaveFocus(); // do primeiro volta ao último
    await user.keyboard('{Home}');
    expect(item('Novo design')).toHaveFocus();
    await user.keyboard('{End}');
    expect(item('Conta')).toHaveFocus();
  });

  it('clique, Enter e Espaço ativam o item, fecham o menu e devolvem o foco ao gatilho', async () => {
    const { user, onNew, onOpen } = setup();
    await user.click(trigger());
    await user.click(item('Novo design'));
    expect(onNew).toHaveBeenCalledOnce();
    await user.keyboard('{Enter}{ArrowDown} ');
    expect(onOpen).toHaveBeenCalledOnce();
    // Link: o jsdom não navega; afirma-se que o menu fecha com Enter e com Espaço.
    for (const key of ['{Enter}', ' ']) {
      await user.click(trigger());
      await user.keyboard('{End}');
      await user.keyboard(key);
      expect(menu()).toBeNull();
      expect(trigger()).toHaveFocus();
    }
  });

  it('Esc fecha e devolve o foco ao gatilho; Tab sai e fecha', async () => {
    const { user } = setup();
    await user.click(trigger());
    await user.keyboard('{Escape}');
    expect(menu()).toBeNull();
    expect(trigger()).toHaveFocus();
    await user.click(trigger());
    await user.tab({ shift: true });
    expect(menu()).toBeNull();
    expect(screen.getByRole('button', { name: 'Fora' })).toHaveFocus();
  });

  it('as teclas tratadas, Backspace e Delete não chegam ao canvas', async () => {
    const { user, onKeyDown } = setup();
    // O vazamento real é o evento nativo chegando ao `document`, onde o React Flow escuta.
    const atDocument = vi.fn();
    document.addEventListener('keydown', atDocument);
    onTestFinished(() => document.removeEventListener('keydown', atDocument));
    await user.click(trigger());
    expect(item('Novo design')).toHaveFocus();
    onKeyDown.mockClear();
    atDocument.mockClear();
    await user.keyboard('{ArrowDown}{ArrowUp}{End}{Home}{Backspace}{Delete}');
    expect(item('Novo design')).toHaveFocus();
    expect(menu()).not.toBeNull();
    expect(onKeyDown).not.toHaveBeenCalled();
    expect(atDocument).not.toHaveBeenCalled();

    // O Esc tratado também fica no menu.
    await user.keyboard('{Escape}');
    expect(menu()).toBeNull();
    expect(atDocument).not.toHaveBeenCalled();

    // Controle positivo: as mesmas teclas no gatilho, com o menu fechado, chegam aos dois.
    expect(trigger()).toHaveFocus();
    await user.keyboard('{Backspace}');
    expect(onKeyDown).toHaveBeenCalledOnce();
    expect(atDocument).toHaveBeenCalledOnce();
  });

  it('não tem violações de axe, aberto', async () => {
    const { user } = setup();
    await user.click(trigger());
    await expectNoAxeViolations(document.body);
  });

  it('itens sem sublinhado, só tokens e reduced-motion', () => {
    expect(css()['.item']).toMatchObject({ 'text-decoration': 'none', color: 'var(--text)' });
    expect(css()['.item:focus']).toMatchObject({ 'background-color': 'var(--active)' });
    expect(css()['@media (prefers-reduced-motion: reduce) .item']).toMatchObject({
      transition: 'none',
    });
    for (const decls of Object.values(css())) {
      for (const value of Object.values(decls)) expect(value).not.toMatch(/#|\d\s*px\b/);
    }
  });
});

describe('MenuLink e isSafeHref', () => {
  const ok =
    '/conta conta ./conta ../conta #topo ?a=1 /conta?a=1#x https://example.com/a http://example.com HTTPS://example.com';
  it.each(ok.split(' '))('aceita %s', (href) => expect(isSafeHref(href)).toBe(true));

  // Espaço separa os casos; \t e \n entram por escape, e `_` vira espaço.
  const bad =
    'javascript:alert(1) JavaScript:alert(1) _javascript:alert(1) java\tscript:alert(1) java\nscript:alert(1) \u0001javascript:alert(1) data:text/html,<script>alert(1)</script> vbscript:msgbox(1) file:///etc/passwd blob:https://example.com/x ftp://example.com mailto:a@b.c //evil.example \\\\evil.example /\\evil.example ///evil.example https:// http:///x _';
  it.each(bad.split(' '))('recusa %j', (raw) =>
    expect(isSafeHref(raw.replace(/^_$/, ' ').replace(/^_/, ' '))).toBe(false),
  );

  it('não renderiza o item quando o href é recusado', async () => {
    expect(isSafeHref('')).toBe(false);
    render(
      <Menu label="Conta" trigger={(props) => <Button {...props}>Conta</Button>}>
        <MenuLink href="javascript:alert(1)">Sair</MenuLink>
        <MenuLink href="/conta">Conta</MenuLink>
      </Menu>,
    );
    await userEvent.setup().click(screen.getByRole('button', { name: 'Conta' }));
    expect(screen.queryByText('Sair')).toBeNull();
    expect(document.querySelector('[href^="javascript"]')).toBeNull();
    expect(screen.getByRole('menuitem', { name: 'Conta' })).toHaveAttribute('href', '/conta');
  });
});
