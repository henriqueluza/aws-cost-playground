import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import {
  NumberField,
  SelectField,
  TextField,
  type NumberFieldProps,
  type SelectFieldProps,
  type TextFieldProps,
} from './index';

it('os tipos das props rejeitam o que o campo controla', () => {
  const html = { __html: '<b>x</b>' };
  // Só checa tipos: o que importa é cada @ts-expect-error pegar um erro (tsc os reprova se sobrarem).
  const props = [
    // @ts-expect-error HTML cru não entra
    <TextField key="t3" label="a" dangerouslySetInnerHTML={html} />,
    // @ts-expect-error o campo controla a classe
    <TextField key="t4" label="a" className="x" />,
    // @ts-expect-error o campo controla o estilo
    <TextField key="t5" label="a" style={{ color: 'red' }} />,
    // @ts-expect-error HTML cru não entra
    <NumberField key="n3" label="a" dangerouslySetInnerHTML={html} />,
    // @ts-expect-error o campo controla a classe
    <NumberField key="n4" label="a" className="x" />,
    // @ts-expect-error o campo controla o estilo
    <NumberField key="n5" label="a" style={{ color: 'red' }} />,
    // @ts-expect-error HTML cru não entra
    <SelectField key="s3" label="a" dangerouslySetInnerHTML={html}>
      <option>a</option>
    </SelectField>,
    // @ts-expect-error o campo controla a classe
    <SelectField key="s4" label="a" className="x">
      <option>a</option>
    </SelectField>,
    // @ts-expect-error o campo controla o estilo
    <SelectField key="s5" label="a" style={{ color: 'red' }}>
      <option>a</option>
    </SelectField>,
  ];
  expect(props).toHaveLength(9);
  // Atributos com hífen não passam pela checagem de JSX; objetos literais passam.
  const aria: TextFieldProps[] = [
    // @ts-expect-error o rótulo visível é o nome acessível
    { label: 'a', 'aria-label': 'b' },
    // @ts-expect-error o rótulo visível é o nome acessível
    { label: 'a', 'aria-labelledby': 'b' },
  ];
  const num: NumberFieldProps[] = [
    // @ts-expect-error o rótulo visível é o nome acessível
    { label: 'a', 'aria-label': 'b' },
    // @ts-expect-error o rótulo visível é o nome acessível
    { label: 'a', 'aria-labelledby': 'b' },
  ];
  const sel: Omit<SelectFieldProps, 'children'>[] = [
    // @ts-expect-error o rótulo visível é o nome acessível
    { label: 'a', 'aria-label': 'b' },
    // @ts-expect-error o rótulo visível é o nome acessível
    { label: 'a', 'aria-labelledby': 'b' },
  ];
  expect([...aria, ...num, ...sel]).toHaveLength(6);
});

it('repassa o title (motivo do desabilitado) ao controle nos três campos', () => {
  const why = 'Defina a região antes';
  render(
    <>
      <TextField label="Texto" disabled title={why} />
      <NumberField label="Número" disabled title={why} />
      <SelectField label="Seleção" disabled title={why}>
        <option>a</option>
      </SelectField>
    </>,
  );
  expect(screen.getByRole('textbox', { name: 'Texto' })).toHaveAttribute('title', why);
  expect(screen.getByRole('textbox', { name: 'Número' })).toHaveAttribute('title', why);
  expect(screen.getByRole('combobox', { name: 'Seleção' })).toHaveAttribute('title', why);
});

it('NumberField: clique na unidade ou na margem põe o cursor no fim do valor', async () => {
  render(<NumberField label="Uso" unit="GB/mês" defaultValue="12,5" />);
  const input = screen.getByRole<HTMLInputElement>('textbox', { name: 'Uso' });
  await userEvent.click(screen.getByText('GB/mês'));
  expect(input).toHaveFocus();
  expect(input.selectionStart).toBe(4);
  expect(input.selectionEnd).toBe(4);
  input.blur();
  input.setSelectionRange(0, 0);
  await userEvent.click(input.parentElement as HTMLElement); // margem da caixa
  expect(input).toHaveFocus();
  expect(input.selectionStart).toBe(4);
});

it('NumberField: botão que não é o principal não move o foco', () => {
  render(<NumberField label="Uso" unit="GB/mês" defaultValue="1" />);
  const input = screen.getByRole('textbox', { name: 'Uso' });
  const notPrevented = fireEvent.mouseDown(screen.getByText('GB/mês'), { button: 2 });
  expect(notPrevented).toBe(true);
  expect(input).not.toHaveFocus();
});

it('NumberField: clicar no próprio input mantém o comportamento nativo', async () => {
  render(<NumberField label="Uso" unit="GB/mês" defaultValue="12,5" />);
  const input = screen.getByRole<HTMLInputElement>('textbox', { name: 'Uso' });
  const spy = vi.spyOn(input, 'setSelectionRange');
  expect(fireEvent.mouseDown(input)).toBe(true); // sem preventDefault
  await userEvent.click(input);
  expect(spy).not.toHaveBeenCalled(); // o campo não reposiciona o cursor
});

it('NumberField: campo já focado mantém o cursor ao clicar na unidade', async () => {
  render(<NumberField label="Uso" unit="GB/mês" defaultValue="12,5" />);
  const input = screen.getByRole<HTMLInputElement>('textbox', { name: 'Uso' });
  input.focus();
  input.setSelectionRange(1, 1);
  await userEvent.click(screen.getByText('GB/mês'));
  expect(input).toHaveFocus();
  expect(input.selectionStart).toBe(1);
});
