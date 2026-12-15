import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useMoney } from '@/shared/hooks/useMoney';
import { SelectField } from '@/shared/ui/SelectField';
import { TextareaField } from '@/shared/ui/TextareaField';
import { TextField } from '@/shared/ui/TextField';
import type { DiscountChoice, DocumentFormValues, DocumentKind } from '../schemas/document-schema';

interface DocumentOptionsFieldsProps {
  kind: DocumentKind;
  register: UseFormRegister<DocumentFormValues>;
  errors: FieldErrors<DocumentFormValues>;
  discountType: DiscountChoice;
  /** Changement du type de remise : la valeur saisie est vidée (10 % ≠ 10 Ar). */
  onDiscountTypeChange: () => void;
  vatSubject: boolean;
}

/** Remise globale, notes et conditions d'un devis, d'une commande ou d'une facture. */
export function DocumentOptionsFields({
  kind,
  register,
  errors,
  discountType,
  onDiscountTypeChange,
  vatSubject,
}: DocumentOptionsFieldsProps) {
  const { t } = useTranslation('sales');
  const money = useMoney();
  return (
    <>
      <div className="grid gap-5 md:grid-cols-2">
        <SelectField
          label={t('editor.globalDiscount')}
          placeholder={t('editor.lines.noDiscount')}
          options={[
            { value: 'PERCENT', label: t('editor.lines.discountPercent') },
            { value: 'AMOUNT', label: t('editor.lines.discountAmount') },
          ]}
          {...register('discountType', { onChange: onDiscountTypeChange })}
        />
        <TextField
          label={t('editor.globalDiscountValue')}
          inputMode="decimal"
          compact
          autoComplete="off"
          disabled={discountType === ''}
          inputClassName="text-right tabular-nums"
          endAdornment={
            discountType === '' ? undefined : (
              <span className="pr-3 text-sm text-text-secondary">
                {discountType === 'PERCENT' ? t('editor.lines.percentUnit') : money.suffix}
              </span>
            )
          }
          error={errors.discount?.message}
          {...register('discount')}
        />
      </div>
      {!vatSubject && <p className="text-sm text-text-secondary">{t('editor.vatNotSubject')}</p>}
      <TextareaField
        label={t('editor.notes')}
        placeholder={t('editor.notesPlaceholder')}
        rows={3}
        error={errors.notes?.message}
        {...register('notes')}
      />
      {/* Une commande n'a pas de conditions (CreateSalesOrderDto) */}
      {kind !== 'order' && (
        <div className="flex flex-col gap-1.5">
          <TextareaField
            label={t('editor.terms')}
            rows={3}
            error={errors.terms?.message}
            {...register('terms')}
          />
          <p className="text-sm text-text-secondary">{t('editor.termsHint')}</p>
        </div>
      )}
    </>
  );
}
