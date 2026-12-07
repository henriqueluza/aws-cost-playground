import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import contract from '../../../../../contracts/blocks.json';
import { expectNoAxeViolations } from '../../../test/axe';
import type { BlockType } from '../../pricing';
import { designStore } from '../hooks/designStore';
import { EMPTY_STATE } from '../model/editorState';
import { BLOCK_DRAG_MIME, dropBlock } from '../model/palette';
import { PalettePanel } from './PalettePanel';
import { SERVICE_ICONS } from './serviceIcons/serviceIcons';

/** Os itens da paleta: os botões que não são o "i". */
const items = () => screen.getAllByRole('button', { name: /^(?!Sobre )/ });

afterEach(() => designStore.setState(EMPTY_STATE));

describe('PalettePanel', () => {
  it('mostra todos os blocos do contrato, em um grupo por categoria', () => {
    render(<PalettePanel />);
    const names = contract.blocks.map((b) => b.name);
    for (const name of names) expect(screen.getByRole('button', { name })).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(40); // 20 itens e 20 botões "i"
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Computação',
      'Armazenamento',
      'Banco de dados',
      'Rede',
      'Integração',
      'Segurança',
      'Gerenciamento',
      'Ferramentas de desenvolvimento',
    ]);
    const group = screen.getByRole('list', { name: 'Computação' });
    expect(
      within(group)
        .getAllByRole('button', { name: /^(?!Sobre )/ })
        .map((b) => b.textContent),
    ).toEqual(['EC2', 'ECS', 'Lambda']);
  });

  it('cada item leva o ícone oficial do próprio serviço', () => {
    render(<PalettePanel />);
    for (const { type, name } of contract.blocks) {
      const icon = screen.getByRole('button', { name }).querySelector('img');
      expect(icon, type).toHaveAttribute('src', SERVICE_ICONS[type as BlockType]);
    }
  });

  it.each(contract.blocks.map((b) => [b.name, b.category] as const))(
    '%s fica no bloco da categoria %s',
    (name, category) => {
      render(<PalettePanel />);
      expect(screen.getByRole('button', { name })).toHaveAttribute('data-group', category);
    },
  );

  it('filtra pela busca e mostra o estado vazio, que limpa a busca', async () => {
    const user = userEvent.setup();
    render(<PalettePanel />);
    await user.type(screen.getByLabelText('Buscar bloco'), 'SEGURANCA');
    expect(items().map((b) => b.textContent)).toEqual(['Cognito', 'IAM', 'Secrets Manager', 'WAF']);
    await user.clear(screen.getByLabelText('Buscar bloco'));
    await user.type(screen.getByLabelText('Buscar bloco'), 'dynamo');
    expect(items()).toHaveLength(1);
    await user.clear(screen.getByLabelText('Buscar bloco'));
    await user.type(screen.getByLabelText('Buscar bloco'), 'zzz');
    expect(screen.getByRole('heading', { name: 'Nenhum bloco encontrado' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Limpar busca' }));
    expect(screen.getByLabelText('Buscar bloco')).toHaveFocus();
    expect(items()).toHaveLength(20);
  });

  it('adiciona o bloco com Enter e com Espaço, sem sobrepor o anterior', async () => {
    const user = userEvent.setup();
    render(<PalettePanel />);
    await user.tab();
    await user.tab();
    expect(screen.getByRole('button', { name: 'EC2' })).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    const { document, layout } = designStore.getState();
    expect(document.blocks).toHaveLength(2);
    expect(document.blocks[0]).toMatchObject({
      type: 'aws.ec2',
      label: 'EC2',
      attributes: { instanceType: 't3.small' },
      usage: { source: 'default' },
    });
    const [a, b] = document.blocks.map((blk) => layout[blk.id]);
    expect(a).not.toEqual(b);
    expect(screen.getByRole('status')).toHaveTextContent('EC2 adicionado ao canvas.');
  });

  it('navega por setas com um só ponto de Tab', async () => {
    const user = userEvent.setup();
    render(<PalettePanel />);
    const list = items();
    expect(list.filter((b) => b.tabIndex === 0)).toHaveLength(1);
    list[0]?.focus();
    await user.keyboard('{ArrowDown}');
    expect(list[1]).toHaveFocus();
    await user.keyboard('{End}');
    expect(list.at(-1)).toHaveFocus();
    await user.keyboard('{Home}');
    expect(list[0]).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(screen.getByLabelText('Buscar bloco')).toHaveFocus();
  });

  it('começa o arrasto levando só o tipo do bloco', () => {
    render(<PalettePanel />);
    const data: Record<string, string> = {};
    const dataTransfer = { setData: (t: string, v: string) => (data[t] = v), effectAllowed: '' };
    const item = screen.getByRole('button', { name: 'S3' });
    expect(item).toHaveAttribute('draggable', 'true');
    const event = new Event('dragstart', { bubbles: true });
    Object.defineProperty(event, 'dataTransfer', { value: dataTransfer });
    item.dispatchEvent(event);
    expect(data).toEqual({ [BLOCK_DRAG_MIME]: 'aws.s3' });
  });

  it('marca o item arrastado e tira a marca ao soltar ou cancelar', () => {
    render(<PalettePanel />);
    const item = screen.getByRole('button', { name: 'Lambda' });
    const other = screen.getByRole('button', { name: 'S3' });
    expect(item).not.toHaveAttribute('data-dragging');
    const dataTransfer = { setData: () => undefined, effectAllowed: '' };
    fireEvent.dragStart(item, { dataTransfer });
    expect(item).toHaveAttribute('data-dragging');
    expect(other).not.toHaveAttribute('data-dragging');
    fireEvent.dragEnd(item);
    expect(item).not.toHaveAttribute('data-dragging');
  });

  it('o soltar no canvas, com o contrato de dropBlock, adiciona o bloco na posição', () => {
    const state = designStore.getState();
    const dataTransfer = { types: [BLOCK_DRAG_MIME], getData: () => 'aws.lambda' };
    expect(dropBlock(dataTransfer, { x: 300, y: 200 }, state.addBlock)).toBe(true);
    const { document, layout } = designStore.getState();
    expect(document.blocks).toHaveLength(1);
    expect(document.blocks[0]).toMatchObject({
      type: 'aws.lambda',
      attributes: { architecture: 'arm64' },
    });
    expect(layout[document.blocks[0]?.id ?? '']).toEqual({ x: 300, y: 200 });
  });

  it('não tem violação de acessibilidade', async () => {
    const { container } = render(<PalettePanel />);
    await expectNoAxeViolations(container);
  });
});
