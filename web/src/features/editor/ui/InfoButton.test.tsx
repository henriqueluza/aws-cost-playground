import {
  act,
  cleanup,
  createEvent,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import contract from '../../../../../contracts/blocks.json';
import { expectNoAxeViolations } from '../../../test/axe';
import { adrExampleDesign } from '../../../test/designFixtures';
import { designStore } from '../hooks/designStore';
import { EMPTY_HISTORY } from '../model/history';
import { EMPTY_STATE } from '../model/editorState';
import { SERVICE_INFO } from '../model/serviceInfo';
import { InspectorPanel } from './InspectorPanel';
import { PalettePanel } from './PalettePanel';

const doc = structuredClone(adrExampleDesign) as unknown as typeof EMPTY_STATE.document;

beforeEach(() => designStore.setState({ ...EMPTY_STATE, document: doc, history: EMPTY_HISTORY }));
afterEach(() => {
  cleanup();
  designStore.setState(EMPTY_STATE);
});

describe('botão "i" na paleta', () => {
  it('cada item tem "Sobre <serviço>", que abre "O que faz" e "Como usar" com o texto fixo', async () => {
    const user = userEvent.setup();
    render(<PalettePanel />);
    for (const { name } of contract.blocks) {
      expect(screen.getByRole('button', { name: `Sobre ${name}` })).toBeInTheDocument();
    }
    await user.click(screen.getByRole('button', { name: 'Sobre Lambda' }));
    const panel = screen.getByRole('dialog', { name: 'Sobre Lambda' });
    expect(within(panel).getByRole('heading', { name: 'O que faz' })).toBeInTheDocument();
    expect(within(panel).getByRole('heading', { name: 'Como usar' })).toBeInTheDocument();
    expect(within(panel).getByText(SERVICE_INFO['aws.lambda'].what)).toBeInTheDocument();
    expect(within(panel).getByText(SERVICE_INFO['aws.lambda'].howToUse)).toBeInTheDocument();
  });

  it('não adiciona o bloco e não é arrastável', async () => {
    const user = userEvent.setup();
    render(<PalettePanel />);
    const info = screen.getByRole('button', { name: 'Sobre Lambda' });
    await user.click(info);
    await user.keyboard('{Enter}');
    expect(designStore.getState().document.blocks).toHaveLength(doc.blocks.length);
    expect(info.closest('[draggable="true"]')).toBeNull();
    expect(info).not.toHaveAttribute('draggable');
    // o item vizinho continua arrastável e adicionável
    const item = screen.getByRole('button', { name: 'Lambda' });
    expect(item).toHaveAttribute('draggable', 'true');
    expect(item).not.toContainElement(info);
    await user.click(item);
    expect(designStore.getState().document.blocks).toHaveLength(doc.blocks.length + 1);
  });

  it('as setas percorrem só os itens, sem parar nos botões "i"', async () => {
    const user = userEvent.setup();
    render(<PalettePanel />);
    screen.getByRole('button', { name: 'EC2' }).focus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('button', { name: 'ECS' })).toHaveFocus();
    await user.keyboard('{ArrowDown}{ArrowUp}');
    expect(screen.getByRole('button', { name: 'ECS' })).toHaveFocus();
    await user.keyboard('{End}');
    const items = screen.getAllByRole('button').filter((b) => b.hasAttribute('draggable'));
    expect(items.at(-1)).toHaveFocus();
    await user.keyboard('{Home}');
    expect(items[0]).toHaveFocus();
  });

  it('Enter, Espaço e setas no "i" não adicionam bloco nem movem o foco para outro item', async () => {
    const user = userEvent.setup();
    render(<PalettePanel />);
    screen.getByRole('button', { name: 'EC2' }).focus();
    await user.tab();
    const info = screen.getByRole('button', { name: 'Sobre EC2' });
    expect(info).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Sobre ECS' })).toHaveAttribute('tabindex', '-1');
    await user.keyboard('{ArrowDown}');
    expect(info).toHaveFocus();
    await user.keyboard(' ');
    expect(screen.getByRole('dialog', { name: 'Sobre EC2' })).toBeInTheDocument();
    expect(designStore.getState().document.blocks).toHaveLength(doc.blocks.length);
  });

  it('Esc fecha e devolve o foco ao "i"', async () => {
    const user = userEvent.setup();
    render(<PalettePanel />);
    const info = screen.getByRole('button', { name: 'Sobre S3' });
    await user.click(info);
    act(() => screen.getByRole('dialog', { name: 'Sobre S3' }).focus());
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(info).toHaveFocus();
  });

  it('Backspace e Delete dentro do popover não chegam ao document (o React Flow apaga por lá)', async () => {
    const user = userEvent.setup();
    render(<PalettePanel />);
    const atDocument = vi.fn();
    document.addEventListener('keydown', atDocument);
    onTestFinished(() => document.removeEventListener('keydown', atDocument));
    await user.click(screen.getByRole('button', { name: 'Sobre S3' }));
    const panel = screen.getByRole('dialog', { name: 'Sobre S3' });
    act(() => panel.focus());
    atDocument.mockClear();
    for (const key of ['Backspace', 'Delete']) {
      const event = createEvent.keyDown(panel, { key, bubbles: true });
      fireEvent(panel, event);
    }
    expect(atDocument).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: 'Sobre S3' })).toBeInTheDocument();
  });

  it('não tem violações de axe, fechado e aberto', async () => {
    const user = userEvent.setup();
    const { container } = render(<PalettePanel />);
    await expectNoAxeViolations(container);
    await user.click(screen.getByRole('button', { name: 'Sobre Lambda' }));
    await expectNoAxeViolations(container);
  });
});

describe('botão "i" no inspetor', () => {
  it('o título do bloco tem o mesmo botão, com o texto do serviço', async () => {
    const user = userEvent.setup();
    designStore.getState().select({ kind: 'block', id: 'blk_fn_api' });
    const { container } = render(<InspectorPanel />);
    expect(screen.getByRole('heading', { name: 'Lambda' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Sobre Lambda' }));
    const panel = screen.getByRole('dialog', { name: 'Sobre Lambda' });
    expect(within(panel).getByText(SERVICE_INFO['aws.lambda'].what)).toBeInTheDocument();
    await expectNoAxeViolations(container);
    await user.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: 'Sobre Lambda' })).toHaveFocus();
  });
});
