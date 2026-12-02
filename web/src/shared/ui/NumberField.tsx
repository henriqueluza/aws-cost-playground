import { useId, type MouseEvent } from 'react';
import { Field, fieldBoxClass, useFieldControl, type FieldBaseProps } from './Field';
import styles from './Field.module.css';
import type { NativeInputProps } from './TextField';

export type NumberFieldProps = Omit<NativeInputProps, 'inputMode'> &
  FieldBaseProps & {
    /** Unidade dentro do campo, à direita (ex.: `GB/mês`); entra na descrição acessível. */
    unit?: string;
    /** `decimal` (padrão) traz a vírgula no teclado do celular; `numeric`, só algarismos. */
    inputMode?: 'decimal' | 'numeric';
  };

// Fitts: a caixa inteira é o alvo; clicar na unidade ou na margem foca o input, cursor no fim.
function focusInput(e: MouseEvent<HTMLDivElement>) {
  if (e.button !== 0 || e.target instanceof HTMLInputElement) return;
  e.preventDefault();
  const input = e.currentTarget.querySelector('input');
  if (!input || input === document.activeElement) return;
  input.focus();
  input.setSelectionRange(input.value.length, input.value.length);
}

/** Campo numérico: texto com `inputMode`, algarismos tabulares e a unidade dentro da caixa. */
export function NumberField({ label, error, density, unit, inputMode, ...rest }: NumberFieldProps) {
  const unitId = useId();
  const { errorId, ...aria } = useFieldControl(error, unit ? [unitId] : []);
  const box = fieldBoxClass({ error, density, disabled: rest.disabled }, styles.affix);
  return (
    <Field controlId={aria.id} errorId={errorId} label={label} error={error}>
      <div className={box} onMouseDown={focusInput}>
        <input
          autoComplete="off"
          {...rest}
          {...aria}
          type="text"
          inputMode={inputMode ?? 'decimal'}
          className={styles.bare}
        />
        {unit ? (
          <span id={unitId} className={styles.unit}>
            {unit}
          </span>
        ) : null}
      </div>
    </Field>
  );
}
