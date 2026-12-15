import { Building2, UserRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import type { CustomerType } from '../api/types';

const OPTIONS = [
  { value: 'COMPANY', icon: Building2 },
  { value: 'INDIVIDUAL', icon: UserRound },
] as const satisfies readonly { value: CustomerType; icon: typeof Building2 }[];

interface CustomerTypeFieldProps {
  value: CustomerType;
  onChange: (value: CustomerType) => void;
  name: string;
}

/** Boutons radio natifs présentés en segments. */
export function CustomerTypeField({ value, onChange, name }: CustomerTypeFieldProps) {
  const { t } = useTranslation('customers');
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-sm font-semibold text-text">{t('form.type')}</legend>
      <div className="grid grid-cols-2 gap-2">
        {OPTIONS.map(({ value: option, icon: Icon }) => (
          <label
            key={option}
            className={cn(
              'flex h-11 cursor-pointer items-center justify-center gap-2 rounded-control border text-sm font-medium transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink',
              value === option
                ? 'border-ink bg-info-bg text-ink'
                : 'border-border-strong bg-surface text-text-secondary hover:border-text-disabled',
            )}
          >
            <input
              type="radio"
              name={name}
              value={option}
              checked={value === option}
              onChange={() => {
                onChange(option);
              }}
              className="sr-only"
            />
            <Icon aria-hidden className="size-4.5" strokeWidth={1.8} />
            {t(`type.${option}`)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
