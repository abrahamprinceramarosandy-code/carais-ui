import { zodResolver } from '@hookform/resolvers/zod';
import { Plus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useUnitByName } from '@/shared/reference/queries';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useMoney } from '@/shared/hooks/useMoney';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { FormSection } from '@/shared/ui/FormSection';
import { FormSkeleton } from '@/shared/ui/FormSkeleton';
import { Modal } from '@/shared/ui/Modal';
import { SelectField } from '@/shared/ui/SelectField';
import { TextareaField } from '@/shared/ui/TextareaField';
import { TextField } from '@/shared/ui/TextField';
import { useSupplierOptions } from '../api/queries';
import type { SupplierChoice } from '../api/types';
import {
  applyPurchaseOrderFieldErrors,
  createPurchaseOrderSchema,
  freeOrderLine,
  previewPurchaseOrder,
  type PurchaseOrderFormValues,
  productToOrderLine,
} from '../schemas/purchase-order-schema';
import { ProductPickerDialog } from './ProductPickerDialog';
import { PurchaseOrderLineFields } from './PurchaseOrderLineFields';
import { QuickSupplierForm, QuickSupplierLink } from './QuickSupplierForm';
import { vatContext } from '@/shared/lib/vat-context';
import { useCurrentUser } from '@/shared/auth/session';

interface PurchaseOrderFormProps {
  defaultValues: PurchaseOrderFormValues;
  /** Fournisseur déjà enregistré (modification), proposé même s'il a été désactivé depuis. */
  currentSupplier?: { id: string; name: string };
  submitLabel: string;
  cancelHref: string;
  /** Lève une ApiError en cas d'échec (les 422 sont reportées sur les champs). */
  onSubmit: (values: PurchaseOrderFormValues) => Promise<void>;
}

/** La liste des fournisseurs doit être chargée avant le premier rendu (valeur du champ fournisseur). */
export function PurchaseOrderForm(props: PurchaseOrderFormProps) {
  const suppliers = useSupplierOptions();
  if (suppliers.isPending) return <FormSkeleton />;
  return <PurchaseOrderFields {...props} />;
}

function PurchaseOrderFields({
  defaultValues,
  currentSupplier,
  submitLabel,
  cancelHref,
  onSubmit,
}: PurchaseOrderFormProps) {
  const { t } = useTranslation('purchases');
  const { company } = useCurrentUser();
  const { t: tc } = useTranslation();
  const unitByName = useUnitByName();
  const online = useOnlineStatus();
  const money = useMoney();
  const getErrorMessage = useErrorMessage();
  const suppliers = useSupplierOptions();
  const schema = useMemo(
    () => createPurchaseOrderSchema(t, money.decimals, { tc, unitOf: unitByName }),
    [t, money.decimals, tc, unitByName],
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [creatingSupplier, setCreatingSupplier] = useState(false);
  // Fournisseur créé ou choisi depuis la création rapide : proposé avant que la liste ne soit relue
  const [addedSupplier, setAddedSupplier] = useState<SupplierChoice | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<PurchaseOrderFormValues>({ resolver: zodResolver(schema), defaultValues });
  const lines = useFieldArray({ control, name: 'lines', keyName: 'key' });
  const [watchedLines, orderDate, discountType, discount] = useWatch({
    control,
    name: ['lines', 'orderDate', 'discountType', 'discount'],
  });
  const preview = previewPurchaseOrder({ lines: watchedLines, discountType, discount }, money.decimals);
  // Sans TVA (entreprise non assujettie, aucun taux saisi) : « Sous-total » et « Total », sans HT ni TTC
  const withVat = company.vatSubject || (preview.vatAmount ?? 0) > 0;
  const context = vatContext(withVat);

  // Le champ (non contrôlé) ne peut prendre la valeur qu'une fois l'option du nouveau fournisseur affichée
  useEffect(() => {
    if (addedSupplier) setValue('supplierId', addedSupplier.id, { shouldDirty: true, shouldValidate: true });
  }, [addedSupplier, setValue]);

  const supplierOptions = (suppliers.data?.items ?? []).map((supplier) => ({
    value: supplier.id,
    label: supplier.name,
  }));
  for (const extra of [currentSupplier, addedSupplier]) {
    if (extra && !supplierOptions.some((option) => option.value === extra.id)) {
      supplierOptions.unshift({ value: extra.id, label: extra.name });
    }
  }

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await onSubmit(values);
    } catch (error) {
      setFormError(applyPurchaseOrderFieldErrors(error, setError) ? null : getErrorMessage(error));
    }
  });

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-5">
      {formError && <Alert tone="danger">{formError}</Alert>}

      <FormSection title={t('orders.form.sections.supplier')}>
        <div className="flex flex-col gap-1 md:col-span-2">
          <SelectField
            label={t('orders.form.supplier')}
            placeholder={t('orders.form.supplierPlaceholder')}
            options={supplierOptions}
            error={errors.supplierId?.message}
            {...register('supplierId')}
          />
          <QuickSupplierLink
            onClick={() => {
              setCreatingSupplier(true);
            }}
          />
        </div>
        <TextField
          label={t('orders.form.orderDate')}
          type="date"
          error={errors.orderDate?.message}
          {...register('orderDate')}
        />
        <TextField
          label={t('orders.form.expectedDate')}
          type="date"
          min={orderDate || undefined}
          error={errors.expectedDate?.message}
          {...register('expectedDate')}
        />
      </FormSection>

      <FormSection title={t('orders.form.sections.lines')}>
        <div className="flex flex-col gap-3 md:col-span-2">
          {lines.fields.length === 0 ? (
            <p className="text-sm text-text-secondary">{t('products.empty')}</p>
          ) : (
            <ul className="divide-y divide-border-subtle rounded-control border border-border">
              {lines.fields.map((line, index) => (
                <PurchaseOrderLineFields
                  key={line.key}
                  index={index}
                  control={control}
                  register={register}
                  errors={errors}
                  allowDecimals={unitByName(line.unit)?.allowDecimals ?? true}
                  previewTotal={preview.lines[index]?.subtotal ?? 0}
                  withVat={withVat}
                  onDiscountTypeChange={() => {
                    setValue(`lines.${index}.discount`, '');
                  }}
                  onRemove={() => {
                    lines.remove(index);
                  }}
                />
              ))}
            </ul>
          )}
          {errors.lines?.message || errors.lines?.root?.message ? (
            <p className="text-sm text-danger-fg">{errors.lines.message ?? errors.lines.root?.message}</p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                setPicking(true);
              }}
            >
              <Plus aria-hidden className="size-4.5" strokeWidth={2} />
              {t('products.add')}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                lines.append(freeOrderLine());
              }}
            >
              <Plus aria-hidden className="size-4.5" strokeWidth={2} />
              {t('orders.form.addFreeLine')}
            </Button>
          </div>
          {lines.fields.length > 0 && (
            <div className="flex flex-col gap-3 self-stretch border-t border-border-subtle pt-3 text-sm md:min-w-80 md:self-end">
              <fieldset className="grid grid-cols-2 gap-3">
                <legend className="mb-1 text-sm font-semibold text-text">
                  {t('orders.form.globalDiscount')}
                </legend>
                <SelectField
                  label={t('orders.form.globalDiscountType')}
                  options={[
                    { value: 'PERCENT', label: t('orders.form.discountPercent') },
                    { value: 'AMOUNT', label: t('orders.form.discountAmount') },
                  ]}
                  placeholder={t('orders.form.noDiscount')}
                  {...register('discountType', {
                    onChange: () => {
                      setValue('discount', '');
                    },
                  })}
                />
                <TextField
                  label={t('orders.form.globalDiscountValue')}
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
                  error={errors.discount?.message}
                  {...register('discount')}
                />
              </fieldset>
              <dl className="flex flex-col gap-1.5">
                <div className="flex justify-between gap-6">
                  <dt className="text-text-secondary">{t('orders.form.linesSubtotal', { context })}</dt>
                  <dd className="tabular-nums">{money.format(preview.subtotal)}</dd>
                </div>
                {preview.discountAmount > 0 && (
                  <div className="flex justify-between gap-6">
                    <dt className="text-text-secondary">{t('orders.form.discountTotal')}</dt>
                    <dd className="tabular-nums">
                      {t('orders.form.discountTotalAmount', { amount: money.format(preview.discountAmount) })}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between gap-6">
                  <dt className="text-text-secondary">{t('orders.form.vat')}</dt>
                  <dd className="tabular-nums">
                    {preview.vatAmount === null ? '—' : money.format(preview.vatAmount)}
                  </dd>
                </div>
                <div className="flex justify-between gap-6 text-md font-bold">
                  <dt>{t('orders.form.total', { context })}</dt>
                  <dd className="tabular-nums">
                    {preview.total === null ? '—' : money.format(preview.total)}
                  </dd>
                </div>
              </dl>
              <p className="text-xs text-text-secondary">{t('orders.form.previewHint')}</p>
            </div>
          )}
        </div>
      </FormSection>

      <FormSection title={t('orders.form.sections.notes')}>
        <TextareaField
          label={t('orders.form.notes')}
          className="md:col-span-2"
          error={errors.notes?.message}
          {...register('notes')}
        />
      </FormSection>

      <div className="flex flex-col-reverse gap-2 md:flex-row md:justify-end">
        <ButtonLink to={cancelHref} variant="secondary">
          {t('orders.form.cancel')}
        </ButtonLink>
        <Button type="submit" loading={isSubmitting} disabled={!online}>
          {submitLabel}
        </Button>
      </div>

      <ProductPickerDialog
        open={picking}
        onOpenChange={setPicking}
        selectedIds={new Set(lines.fields.flatMap((line) => (line.productId ? [line.productId] : [])))}
        onPick={(product) => {
          lines.append(productToOrderLine(product));
        }}
      />
      <Modal
        open={creatingSupplier}
        onOpenChange={setCreatingSupplier}
        title={t('quickSupplier.title')}
        description={t('quickSupplier.description')}
      >
        {creatingSupplier && (
          <QuickSupplierForm
            onCreated={(supplier) => {
              setAddedSupplier(supplier);
              setCreatingSupplier(false);
            }}
            onCancel={() => {
              setCreatingSupplier(false);
            }}
          />
        )}
      </Modal>
    </form>
  );
}
