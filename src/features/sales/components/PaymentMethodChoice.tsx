import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import type { PaymentMethod } from '@/shared/lib/payment-methods';

interface PaymentMethodChoiceProps {
  name: string;
  /** Moyens proposés (ceux que l'entreprise accepte). */
  methods: readonly PaymentMethod[];
  value: PaymentMethod;
  onChange: (method: PaymentMethod) => void;
  disabled?: boolean;
}

/** « Payé par » : boutons radio natifs présentés en tuiles, deux par ligne. */
export function PaymentMethodChoice({
  name,
  methods,
  value,
  onChange,
  disabled = false,
}: PaymentMethodChoiceProps) {
  const { t } = useTranslation('sales');
  const { t: tc } = useTranslation();
  return (
    <fieldset className="flex flex-col gap-2" disabled={disabled}>
      <legend className="mb-1 text-sm font-semibold text-text">{t('payments.record.method')}</legend>
      <div className="grid grid-cols-2 gap-3">
        {methods.map((method) => {
          const checked = method === value;
          return (
            <label
              key={method}
              className={cn(
                'flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-card border px-3 text-md font-semibold transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink has-disabled:cursor-not-allowed',
                checked
                  ? 'border-brand bg-brand-tint text-brand-dark'
                  : 'border-border-strong bg-surface text-text hover:border-text-disabled',
              )}
            >
              <input
                type="radio"
                name={name}
                value={method}
                checked={checked}
                onChange={() => {
                  onChange(method);
                }}
                className="sr-only"
              />
              {checked && <Check aria-hidden className="size-4.5" strokeWidth={2.2} />}
              {tc(`paymentMethods.${method}`)}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
