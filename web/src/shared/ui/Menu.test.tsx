import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { expectNoAxeViolations } from '../../test/axe';
import { Button, Menu, MenuItem, MenuLink } from './index';

const trigger = () => screen.getByRole('button', { name: 'Arquivo' });
const menu = () => screen.queryByRole('menu', { name: 'Menu Arquivo' });
const item = (name: string) => screen.getByRole('menuitem', { name });
afterEach(() => vi.restoreAllMocks());

function setup() {
  const [onNew, onLink, onKeyDown] = [vi.fn(), vi.fn(), vi.fn()];
  // jsdom não navega; o app também pode impedir o padrão e usar o roteador.
  onLink.mockImplementation((event: Event) => event.preventDefault());
  render(
    <main onKeyDown={onKeyDown}>
      <Menu label="Menu Arquivo" trigger={(props) => <Button {...props}>Arquivo</Button>}>
        <MenuItem onSelect={onNew}>Novo</MenuItem>
        <MenuLink href="/conta" onSelect={onLink}>
          Conta
        </MenuLink>
        <MenuItem onSelect={vi.fn()}>Sair</MenuItem>
      </Menu>
    </main>,
  );
  return { user: userEvent.setup(), onNew, onLink, onKeyDown };
}

describe('Menu', () => {
  it('abre por clique e foca o primeiro item; o gatilho anuncia o menu', async () => {
    const { user } = setup();
    expect(trigger()).toHaveAttribute('aria-haspopup', 'menu');
    await user.click(trigger());
    expect(menu()).toHaveAttribute('aria-orientation', 'vertical');
    expect(trigger()).toHaveAttribute('aria-controls', menu()?.id);
    expect(item('Novo')).toHaveFocus();
  });

  it('ArrowDown e ArrowUp no gatilho abrem no primeiro e no último item', async () => {
    const { user } = setup();
    trigger().focus();
    await user.keyboard('{ArrowUp}');
    expect(item('Sair')).toHaveFocus();
    await user.keyboard('{Escape}');
    await user.keyboard('{ArrowDown}');
    expect(item('Novo')).toHaveFocus();
  });

  it('setas circulam e Home/End vão às pontas', async () => {
    const { user } = setup();
    await user.click(trigger());
    await user.keyboard('{ArrowDown}');
    expect(item('Conta')).toHaveFocus();
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(item('Novo')).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(item('Sair')).toHaveFocus();
    await user.keyboard('{Home}');
    expect(item('Novo')).toHaveFocus();
    await user.keyboard('{End}');
    expect(item('Sair')).toHaveFocus();
  });

  it('Enter ativa o item-botão, fecha o menu e devolve o foco', async () => {
    const { user, onNew } = setup();
    await user.click(trigger());
    await user.keyboard('{Enter}');
    expect(onNew).toHaveBeenCalledOnce();
    expect(menu()).toBeNull();
    expect(trigger()).toHaveFocus();
  });

  it('o item-link é um <a> com href; ativar chama onSelect e fecha', async () => {
    const { user, onLink } = setup();
    await user.click(trigger());
    expect(item('Conta')).toHaveAttribute('href', '/conta');
    await user.click(item('Conta'));
    expect(onLink).toHaveBeenCalledOnce();
    expect(menu()).toBeNull();
  });

  it('recusa href com esquema que executa código', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <Menu label="m" trigger={(props) => <Button {...props}>Abrir</Button>}>
        <MenuLink href="javascript:alert(1)">Mau</MenuLink>
      </Menu>,
    );
    await expect(userEvent.click(screen.getByRole('button', { name: 'Abrir' }))).rejects.toThrow(
      'href inseguro',
    );
  });

  it('Esc fecha e devolve o foco; clique fora fecha', async () => {
    const { user } = setup();
    await user.click(trigger());
    await user.keyboard('{Escape}');
    expect(menu()).toBeNull();
    expect(trigger()).toHaveFocus();
    await user.click(trigger());
    await user.click(document.body);
    expect(menu()).toBeNull();
  });

  it('Backspace, Delete, setas e Esc tratados não chegam ao canvas', async () => {
    const { user, onKeyDown } = setup();
    await user.click(trigger());
    await user.keyboard('{Backspace}{Delete}{ArrowDown}{Home}{Escape}');
    expect(onKeyDown).not.toHaveBeenCalled();
  });

  it('não tem violações de axe, aberto', async () => {
    const { user } = setup();
    await user.click(trigger());
    await expectNoAxeViolations(document.body);
  });
});
