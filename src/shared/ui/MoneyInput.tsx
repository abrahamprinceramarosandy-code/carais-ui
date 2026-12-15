import { useState } from 'react';
import { formatMoneyInput, formatTypingMoney, parseMoneyInput } from '@/shared/lib/money-input';
import { TextField, type TextFieldProps } from './TextField';

export interface MoneyInputProps extends Omit<
  TextFieldProps,
  'value' | 'onChange' | 'type' | 'inputMode' | 'endAdornment' | 'defaultValue'
> {
  /** Montant entier en plus petite unité de la devise ; null = vide. */
  value: number | null;
  onChange: (value: number | null) => void;
  decimals: number;
  suffix: string;
  allowNegative?: boolean;
}

export function MoneyInput({
  value,
  onChange,
  decimals,
  suffix,
  allowNegative = false,
  large = false,
  onBlur,
  ...props
}: MoneyInputProps) {
  const [text, setText] = useState(() => formatMoneyInput(value, decimals));
  const [syncedValue, setSyncedValue] = useState(value);

  // Valeur changée de l'extérieur (réinitialisation du formulaire) : on resynchronise le texte
  if (value !== syncedValue) {
    setSyncedValue(value);
    setText(formatMoneyInput(value, decimals));
  }

  return (
    <TextField
      {...props}
      type="text"
      inputMode={decimals > 0 ? 'decimal' : 'numeric'}
      autoComplete="off"
      value={text}
      large={large}
      // Grand format : montant aligné à gauche, comme on l'écrit sur un reçu
      inputClassName={large ? 'tabular-nums' : 'text-right font-semibold tabular-nums'}
      endAdornment={
        <span
          className={
            large
              ? 'pr-4 text-xl font-semibold text-text-secondary'
              : 'pr-3.5 text-sm font-semibold text-text-secondary'
          }
        >
          {suffix}
        </span>
      }
      onChange={(event) => {
        const parsed = parseMoneyInput(event.target.value, decimals, allowNegative);
        if (!parsed.ok) return; // caractère refusé : le texte reste inchangé
        setText(formatTypingMoney(event.target.value));
        setSyncedValue(parsed.value);
        onChange(parsed.value);
      }}
      onBlur={(event) => {
        setText(formatMoneyInput(value, decimals));
        onBlur?.(event);
      }}
    />
  );
}
