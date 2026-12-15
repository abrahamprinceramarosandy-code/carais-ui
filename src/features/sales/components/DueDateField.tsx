import { useTranslation } from 'react-i18next';
import { dueDateFromTerm } from '@/shared/lib/calc/due-date';
import { formatDate } from '@/shared/lib/format/date';
import { usePaymentTerms } from '@/shared/reference/queries';
import { FilterChip } from '@/shared/ui/FilterChip';
import { TextField } from '@/shared/ui/TextField';

interface CustomerTerm {
  label: string;
  days: number;
  endOfMonth: boolean;
}

interface DueDateFieldProps {
  issueDate: string;
  /** Échéance choisie (« AAAA-MM-JJ ») ; vide = selon la condition du client (calculée par l'API). */
  value: string;
  onChange: (value: string) => void;
  /** Condition de paiement du client choisi, pour annoncer l'échéance par défaut. */
  customerTerm: CustomerTerm | null;
  error?: string;
  disabled?: boolean;
}

/**
 * « Le client paie » : une pastille par condition de paiement, avec la date d'échéance
 * qu'elle donne, ou une date choisie à la main. Les dates affichées sont des aperçus.
 */
export function DueDateField({
  issueDate,
  value,
  onChange,
  customerTerm,
  error,
  disabled,
}: DueDateFieldProps) {
  const { t } = useTranslation('sales');
  const terms = usePaymentTerms();
  const defaultDue = customerTerm && issueDate ? dueDateFromTerm(issueDate, customerTerm) : null;

  return (
    <fieldset className="flex flex-col gap-2 md:col-span-2" disabled={disabled}>
      <legend className="mb-1 text-sm font-semibold text-text">{t('editor.due.legend')}</legend>
      {issueDate && (terms.data ?? []).length > 0 && (
        <div className="flex flex-wrap gap-2">
          {(terms.data ?? []).map((term) => {
            const due = dueDateFromTerm(issueDate, term);
            return (
              <FilterChip
                key={term.id}
                className="h-11"
                active={value === due}
                onClick={() => {
                  onChange(value === due ? '' : due);
                }}
              >
                {t('editor.due.term', { label: term.label, date: formatDate(due) })}
              </FilterChip>
            );
          })}
        </div>
      )}
      <TextField
        label={t('editor.due.date')}
        type="date"
        compact
        min={issueDate || undefined}
        value={value}
        hint={
          value
            ? undefined
            : customerTerm && defaultDue
              ? t('editor.due.defaultHint', { label: customerTerm.label, date: formatDate(defaultDue) })
              : t('editor.due.defaultHintUnknown')
        }
        error={error}
        onChange={(event) => {
          onChange(event.target.value);
        }}
      />
    </fieldset>
  );
}
