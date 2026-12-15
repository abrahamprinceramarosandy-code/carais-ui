import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { quantityInputMode } from '@/shared/lib/quantity-input';
import { useUnitByName } from '@/shared/reference/queries';
import { applyFieldErrors } from '@/shared/api/form-errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { todayIsoDate } from '@/shared/lib/format/date';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { FormSection } from '@/shared/ui/FormSection';
import { TextareaField } from '@/shared/ui/TextareaField';
import { TextField } from '@/shared/ui/TextField';
import {
  createPriceRequestSchema,
  type PriceRequestFormValues,
  productToRequestLine,
} from '../schemas/price-request-schema';
import { ProductPickerDialog } from './ProductPickerDialog';
import { SupplierPickerDialog } from './SupplierPickerDialog';

interface PriceRequestFormProps {
  defaultValues: PriceRequestFormValues;
  submitLabel: string;
  cancelHref: string;
  /** Lève une ApiError en cas d'échec (les 422 sont reportées sur les champs). */
  onSubmit: (values: PriceRequestFormValues) => Promise<void>;
}

/** Demande de prix : produits et quantités, un ou plusieurs fournisseurs, date limite de réponse. */
export function PriceRequestForm({
  defaultValues,
  submitLabel,
  cancelHref,
  onSubmit,
}: PriceRequestFormProps) {
  const { t } = useTranslation('purchases');
  const { t: tc } = useTranslation();
  const unitByName = useUnitByName();
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const today = todayIsoDate();
  const schema = useMemo(
    () => createPriceRequestSchema(t, today, { tc, unitOf: unitByName }),
    [t, today, tc, unitByName],
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [pickingProduct, setPickingProduct] = useState(false);
  const [pickingSupplier, setPickingSupplier] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PriceRequestFormValues>({ resolver: zodResolver(schema), defaultValues });
  const lines = useFieldArray({ control, name: 'lines', keyName: 'key' });
  const suppliers = useFieldArray({ control, name: 'suppliers', keyName: 'key' });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await onSubmit(values);
    } catch (error) {
      setFormError(
        applyFieldErrors(error, setError, ['lines', 'suppliers', 'responseDeadline', 'notes'])
          ? null
          : getErrorMessage(error),
      );
    }
  });

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-5">
      {formError && <Alert tone="danger">{formError}</Alert>}

      <FormSection title={t('priceRequests.form.sections.products')}>
        <div className="flex flex-col gap-3 md:col-span-2">
          {lines.fields.length === 0 ? (
            <p className="text-sm text-text-secondary">{t('products.empty')}</p>
          ) : (
            <ul className="divide-y divide-border-subtle rounded-control border border-border">
              {lines.fields.map((line, index) => (
                <li key={line.key} className="flex items-end gap-3 px-3.5 py-3">
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5 self-center">
                    <span className="truncate font-semibold text-text">{line.name}</span>
                    <span className="text-xs text-text-secondary tabular-nums">{line.reference}</span>
                  </div>
                  <TextField
                    label={t('products.quantityFor', { name: line.name })}
                    hideLabel
                    inputMode={quantityInputMode(unitByName(line.unit)?.allowDecimals ?? true)}
                    autoComplete="off"
                    className="w-32 shrink-0"
                    endAdornment={<span className="text-sm text-text-secondary">{line.unit}</span>}
                    error={errors.lines?.[index]?.quantity?.message}
                    {...register(`lines.${index}.quantity`)}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="shrink-0 hover:text-danger-fg"
                    aria-label={t('products.remove', { name: line.name })}
                    onClick={() => {
                      lines.remove(index);
                    }}
                  >
                    <Trash2 aria-hidden className="size-4.5" strokeWidth={1.8} />
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {(errors.lines?.root?.message ?? errors.lines?.message) ? (
            <p className="text-sm text-danger-fg">{errors.lines.root?.message ?? errors.lines.message}</p>
          ) : null}
          <Button
            variant="secondary"
            className="self-start"
            onClick={() => {
              setPickingProduct(true);
            }}
          >
            <Plus aria-hidden className="size-4.5" strokeWidth={2} />
            {t('products.add')}
          </Button>
        </div>
      </FormSection>

      <FormSection
        title={t('priceRequests.form.sections.suppliers')}
        description={t('priceRequests.form.sections.suppliersHint')}
      >
        <div className="flex flex-col gap-3 md:col-span-2">
          {suppliers.fields.length === 0 ? (
            <p className="text-sm text-text-secondary">{t('priceRequests.form.suppliersEmpty')}</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {suppliers.fields.map((supplier, index) => (
                <li
                  key={supplier.key}
                  className="flex h-11 items-center gap-1 rounded-pill border border-border bg-surface-alt pr-1 pl-3 text-sm font-semibold text-text"
                >
                  {supplier.name}
                  <button
                    type="button"
                    aria-label={t('priceRequests.form.supplierRemove', { name: supplier.name })}
                    onClick={() => {
                      suppliers.remove(index);
                    }}
                    className="flex size-9 items-center justify-center rounded-item text-text-secondary hover:bg-border-subtle hover:text-text"
                  >
                    <X aria-hidden className="size-4" strokeWidth={2} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {errors.suppliers?.message || errors.suppliers?.root?.message ? (
            <p className="text-sm text-danger-fg">
              {errors.suppliers.message ?? errors.suppliers.root?.message}
            </p>
          ) : null}
          <Button
            variant="secondary"
            className="self-start"
            onClick={() => {
              setPickingSupplier(true);
            }}
          >
            <Plus aria-hidden className="size-4.5" strokeWidth={2} />
            {t('priceRequests.form.addSupplier')}
          </Button>
        </div>
      </FormSection>

      <FormSection title={t('priceRequests.form.sections.deadline')}>
        <TextField
          label={t('priceRequests.form.responseDeadline')}
          type="date"
          min={today}
          error={errors.responseDeadline?.message}
          {...register('responseDeadline')}
        />
        <TextareaField
          label={t('priceRequests.form.notes')}
          placeholder={t('priceRequests.form.notesPlaceholder')}
          className="md:col-span-2"
          error={errors.notes?.message}
          {...register('notes')}
        />
      </FormSection>

      <div className="flex flex-col-reverse gap-2 md:flex-row md:justify-end">
        <ButtonLink to={cancelHref} variant="secondary">
          {t('priceRequests.form.cancel')}
        </ButtonLink>
        <Button type="submit" loading={isSubmitting} disabled={!online}>
          {submitLabel}
        </Button>
      </div>

      <ProductPickerDialog
        open={pickingProduct}
        onOpenChange={setPickingProduct}
        selectedIds={new Set(lines.fields.map((line) => line.productId))}
        onPick={(product) => {
          lines.append(productToRequestLine(product));
        }}
      />
      <SupplierPickerDialog
        open={pickingSupplier}
        onOpenChange={setPickingSupplier}
        selectedIds={new Set(suppliers.fields.map((supplier) => supplier.id))}
        onPick={(supplier) => {
          suppliers.append({ id: supplier.id, name: supplier.name });
        }}
      />
    </form>
  );
}
