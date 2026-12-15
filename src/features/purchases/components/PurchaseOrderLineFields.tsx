import { Trash2 } from 'lucide-react';
import { type Control, Controller, type FieldErrors, type UseFormRegister, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useMoney } from '@/shared/hooks/useMoney';
import { quantityInputMode } from '@/shared/lib/quantity-input';
import { Button } from '@/shared/ui/Button';
import { MoneyInput } from '@/shared/ui/MoneyInput';
import { SelectField } from '@/shared/ui/SelectField';
import { TextField } from '@/shared/ui/TextField';
import type { PurchaseOrderFormValues } from '../schemas/purchase-order-schema';
import { vatContext } from '@/shared/lib/vat-context';

interface PurchaseOrderLineFieldsProps {
  index: number;
  control: Control<PurchaseOrderFormValues>;
  register: UseFormRegister<PurchaseOrderFormValues>;
  errors: FieldErrors<PurchaseOrderFormValues>;
  /** Unité du produit à quantités entières (pièce, sac) : clavier sans virgule. */
  allowDecimals: boolean;
  /** Total HT de la ligne en aperçu (remise de ligne déduite). */
  previewTotal: number;
  /** Bon de commande avec TVA : prix et total « HT ». */
  withVat: boolean;
  /** Changement du type de remise : la valeur saisie est vidée (10 % ≠ 10 Ar). */
  onDiscountTypeChange: () => void;
  onRemove: () => void;
}

/** Une ligne du bon de commande : produit du catalogue ou ligne libre (transport, frais), jamais reçue en stock. */
export function PurchaseOrderLineFields({
  index,
  control,
  register,
  errors,
  allowDecimals,
  previewTotal,
  withVat,
  onDiscountTypeChange,
  onRemove,
}: PurchaseOrderLineFieldsProps) {
  const { t } = useTranslation('purchases');
  const money = useMoney();
  const context = vatContext(withVat);
  const [productId, description, reference, unit, discountType] = useWatch({
    control,
    name: [
      `lines.${index}.productId`,
      `lines.${index}.description`,
      `lines.${index}.reference`,
      `lines.${index}.unit`,
      `lines.${index}.discountType`,
    ],
  });
  const free = productId === null;
  const number = index + 1;
  const name = description.trim() || t('orders.form.line', { number });
  const lineErrors = errors.lines?.[index];

  return (
    <li className="px-3.5 py-3">
      {/* Les champs de chaque ligne portent les mêmes libellés : la légende les distingue */}
      <fieldset className="flex min-w-0 flex-col gap-3">
        <legend className="sr-only">{name}</legend>
        <div className="flex items-start justify-between gap-3">
          {free ? (
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <TextField
                label={t('orders.form.description')}
                placeholder={t('orders.form.descriptionPlaceholder')}
                compact
                autoComplete="off"
                error={lineErrors?.description?.message}
                {...register(`lines.${index}.description`)}
              />
              <span className="text-xs text-text-secondary">{t('orders.form.freeLine')}</span>
            </div>
          ) : (
            <span className="flex min-w-0 flex-col">
              <span className="truncate font-semibold text-text">{description}</span>
              <span className="text-xs text-text-secondary tabular-nums">{reference}</span>
              {lineErrors?.description?.message && (
                <span className="text-sm text-danger-fg">{lineErrors.description.message}</span>
              )}
            </span>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0 hover:text-danger-fg"
            aria-label={free ? t('orders.form.removeLine', { number }) : t('products.remove', { name })}
            onClick={onRemove}
          >
            <Trash2 aria-hidden className="size-4.5" strokeWidth={1.8} />
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <TextField
            label={t('products.quantity')}
            aria-label={t('products.quantityFor', { name })}
            inputMode={quantityInputMode(free || allowDecimals)}
            autoComplete="off"
            compact
            inputClassName="text-right tabular-nums"
            endAdornment={
              free || !unit ? undefined : <span className="pr-3 text-sm text-text-secondary">{unit}</span>
            }
            error={lineErrors?.quantity?.message}
            {...register(`lines.${index}.quantity`)}
          />
          {free && (
            <TextField
              label={t('orders.form.unit')}
              placeholder={t('orders.form.unitPlaceholder')}
              autoComplete="off"
              compact
              error={lineErrors?.unit?.message}
              {...register(`lines.${index}.unit`)}
            />
          )}
          <div className={free ? 'col-span-2' : undefined}>
            <Controller
              control={control}
              name={`lines.${index}.unitPrice`}
              render={({ field }) => (
                <MoneyInput
                  label={t('orders.form.unitPrice', { context })}
                  aria-label={t('orders.form.unitPriceFor', { name, context })}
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
          <TextField
            label={t('orders.form.vatRate')}
            aria-label={t('orders.form.vatRateFor', { name })}
            placeholder={t('orders.form.vatDefault')}
            inputMode="decimal"
            autoComplete="off"
            compact
            inputClassName="text-right tabular-nums"
            error={lineErrors?.vatRate?.message}
            {...register(`lines.${index}.vatRate`)}
          />
          <SelectField
            label={t('orders.form.discountType')}
            options={[
              { value: 'PERCENT', label: t('orders.form.discountPercent') },
              { value: 'AMOUNT', label: t('orders.form.discountAmount') },
            ]}
            placeholder={t('orders.form.noDiscount')}
            {...register(`lines.${index}.discountType`, { onChange: onDiscountTypeChange })}
          />
          <TextField
            label={t('orders.form.discount')}
            inputMode="decimal"
            autoComplete="off"
            compact
            disabled={discountType === ''}
            inputClassName="text-right tabular-nums"
            endAdornment={
              discountType === '' ? undefined : (
                <span className="pr-3 text-sm text-text-secondary">
                  {discountType === 'PERCENT' ? t('orders.form.percentUnit') : money.suffix}
                </span>
              )
            }
            error={lineErrors?.discount?.message}
            {...register(`lines.${index}.discount`)}
          />
          <div className="col-span-2 flex items-end justify-end gap-3 md:col-span-1 md:flex-col md:items-start md:justify-end md:gap-1">
            <span className="text-sm font-medium text-text-secondary">
              {t('orders.form.lineTotal', { context })}
            </span>
            <output className="flex items-center font-semibold text-text tabular-nums md:h-11">
              {money.format(previewTotal)}
            </output>
          </div>
        </div>
      </fieldset>
    </li>
  );
}
