import { ArrowDown, ArrowUp, TriangleAlert, X } from 'lucide-react';
import { type Control, Controller, type FieldErrors, type UseFormRegister, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useMoney } from '@/shared/hooks/useMoney';
import { formatQuantityWithUnit } from '@/shared/lib/format/quantity';
import { quantityInputMode } from '@/shared/lib/quantity-input';
import { Button } from '@/shared/ui/Button';
import { MoneyInput } from '@/shared/ui/MoneyInput';
import { SelectField } from '@/shared/ui/SelectField';
import { TextField } from '@/shared/ui/TextField';
import type { ProductOption } from '../api/types';
import { type DocumentFormValues, type DocumentKind, parseLineQuantity } from '../schemas/document-schema';
import { vatContext } from '@/shared/lib/vat-context';

interface DocumentLineFieldsProps {
  kind: DocumentKind;
  index: number;
  count: number;
  control: Control<DocumentFormValues>;
  register: UseFormRegister<DocumentFormValues>;
  errors: FieldErrors<DocumentFormValues>;
  product: ProductOption | undefined;
  vatSubject: boolean;
  /** Total HT de la ligne en aperçu ; null tant que la saisie est incomplète. */
  previewTotal: number | null;
  /** Changement du type de remise : la valeur saisie est vidée (10 % ≠ 10 Ar). */
  onDiscountTypeChange: () => void;
  onMove: (from: number, to: number) => void;
  onRemove: (index: number) => void;
  disabled: boolean;
}

export function DocumentLineFields({
  kind,
  index,
  count,
  control,
  register,
  errors,
  product,
  vatSubject,
  previewTotal,
  onDiscountTypeChange,
  onMove,
  onRemove,
  disabled,
}: DocumentLineFieldsProps) {
  const { t } = useTranslation('sales');
  const money = useMoney();
  // Entreprise non assujettie : « Prix unitaire » et « Total », sans HT
  const context = vatContext(vatSubject);
  const [productId, quantityText, discountType] = useWatch({
    control,
    name: [`lines.${index}.productId`, `lines.${index}.quantity`, `lines.${index}.discountType`],
  });
  const lineErrors = errors.lines?.[index];
  const number = index + 1;
  const quantity = parseLineQuantity(quantityText);
  // Avertissement sans blocage : le document peut dépasser le stock
  const overStock = product !== undefined && quantity !== null && quantity > product.stockQuantity;

  return (
    <li className="rounded-card border border-border p-3 md:p-4">
      {/* Les champs de chaque ligne portent les mêmes libellés : la légende les distingue */}
      <fieldset className="flex min-w-0 flex-col gap-3">
        <legend className="sr-only">{t('editor.lines.line', { number })}</legend>
        <div className="flex items-start gap-2">
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <TextField
              label={t('editor.lines.description')}
              placeholder={productId ? undefined : t('editor.lines.descriptionFreePlaceholder')}
              compact
              autoComplete="off"
              error={lineErrors?.description?.message}
              {...register(`lines.${index}.description`)}
            />
            <p className="flex flex-wrap items-center gap-x-2 text-xs text-text-secondary">
              {product ? (
                <>
                  <span>{product.reference}</span>
                  <span aria-hidden>·</span>
                  <span className="tabular-nums">
                    {t('editor.lines.stock', {
                      quantity: formatQuantityWithUnit(product.stockQuantity, product.unit.name),
                    })}
                  </span>
                </>
              ) : (
                !productId && <span>{t('editor.lines.freeLine')}</span>
              )}
            </p>
            {overStock && (
              <p className="flex items-start gap-1.5 text-sm text-warning-fg">
                <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={2} />
                {t(`editor.kinds.${kind}.stockLow`, {
                  quantity: formatQuantityWithUnit(product.stockQuantity, product.unit.name),
                })}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <TextField
            label={t('editor.lines.quantity')}
            inputMode={quantityInputMode(product?.unit.allowDecimals ?? true)}
            compact
            autoComplete="off"
            inputClassName="text-right tabular-nums"
            error={lineErrors?.quantity?.message}
            {...register(`lines.${index}.quantity`)}
          />
          <TextField
            label={t('editor.lines.unit')}
            compact
            autoComplete="off"
            error={lineErrors?.unitLabel?.message}
            {...register(`lines.${index}.unitLabel`)}
          />
          <div className="col-span-2">
            <Controller
              control={control}
              name={`lines.${index}.unitPrice`}
              render={({ field }) => (
                <MoneyInput
                  label={t('editor.lines.unitPrice', { context })}
                  compact
                  name={field.name}
                  ref={field.ref}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  decimals={money.decimals}
                  suffix={money.suffix}
                  error={lineErrors?.unitPrice?.message}
                />
              )}
            />
          </div>
          <SelectField
            className="col-span-2"
            label={t('editor.lines.discountType')}
            options={[
              { value: 'PERCENT', label: t('editor.lines.discountPercent') },
              { value: 'AMOUNT', label: t('editor.lines.discountAmount') },
            ]}
            placeholder={t('editor.lines.noDiscount')}
            {...register(`lines.${index}.discountType`, { onChange: onDiscountTypeChange })}
          />
          <TextField
            label={t('editor.lines.discount')}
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
            error={lineErrors?.discount?.message}
            {...register(`lines.${index}.discount`)}
          />
          {vatSubject && (
            <TextField
              label={t('editor.lines.vatRate')}
              placeholder={product?.vatRate != null ? String(product.vatRate) : t('editor.lines.vatDefault')}
              inputMode="decimal"
              compact
              autoComplete="off"
              inputClassName="text-right tabular-nums"
              error={lineErrors?.vatRate?.message}
              {...register(`lines.${index}.vatRate`)}
            />
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border-subtle pt-2">
          <div className="flex gap-0.5">
            <Button
              variant="ghost"
              size="iconSm"
              aria-label={t('editor.lines.moveUp', { number })}
              disabled={disabled || index === 0}
              onClick={() => {
                onMove(index, index - 1);
              }}
            >
              <ArrowUp aria-hidden className="size-4.5" strokeWidth={1.8} />
            </Button>
            <Button
              variant="ghost"
              size="iconSm"
              aria-label={t('editor.lines.moveDown', { number })}
              disabled={disabled || index === count - 1}
              onClick={() => {
                onMove(index, index + 1);
              }}
            >
              <ArrowDown aria-hidden className="size-4.5" strokeWidth={1.8} />
            </Button>
            <Button
              variant="ghost"
              size="iconSm"
              className="hover:text-danger-fg"
              aria-label={t('editor.lines.remove', { number })}
              disabled={disabled}
              onClick={() => {
                onRemove(index);
              }}
            >
              <X aria-hidden className="size-4.5" strokeWidth={1.8} />
            </Button>
          </div>
          <div className="flex items-baseline gap-3">
            <span className="text-sm text-text-secondary">{t('editor.lines.total', { context })}</span>
            <output className="text-md font-semibold text-text tabular-nums">
              {previewTotal === null ? '—' : money.format(previewTotal)}
            </output>
          </div>
        </div>
      </fieldset>
    </li>
  );
}
