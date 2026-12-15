import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { applyFieldErrors } from '@/shared/api/form-errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { useMoney } from '@/shared/hooks/useMoney';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { quantityInputMode } from '@/shared/lib/quantity-input';
import { useProductCategories, useUnits } from '@/shared/reference/queries';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { FormSection } from '@/shared/ui/FormSection';
import { FormSkeleton } from '@/shared/ui/FormSkeleton';
import { MoneyInput } from '@/shared/ui/MoneyInput';
import { SelectField } from '@/shared/ui/SelectField';
import { TextareaField } from '@/shared/ui/TextareaField';
import { TextField } from '@/shared/ui/TextField';
import { formatRateTenths, marginPreview } from '../lib/margin';
import {
  createProductSchema,
  type PriceAccess,
  PRODUCT_FORM_FIELDS,
  type ProductFormValues,
} from '../schemas/product-schema';

interface ProductFormProps {
  mode: 'create' | 'edit';
  defaultValues: ProductFormValues;
  access: PriceAccess;
  vatSubject: boolean;
  /** Lève une ApiError en cas d'échec (les 422 sont reportées sur les champs). */
  onSubmit: (values: ProductFormValues) => Promise<void>;
  cancelHref: string;
  submitting: boolean;
}

/**
 * Les listes déroulantes doivent avoir leurs options avant le premier rendu : sinon, en modification,
 * la valeur enregistrée (unité, catégorie) ne peut pas être sélectionnée et le champ paraît vide.
 */
export function ProductForm(props: ProductFormProps) {
  const categories = useProductCategories();
  const units = useUnits();
  if (categories.isPending || units.isPending) return <FormSkeleton />;
  return <ProductFormFields {...props} />;
}

function ProductFormFields({
  mode,
  defaultValues,
  access,
  vatSubject,
  onSubmit,
  cancelHref,
  submitting,
}: ProductFormProps) {
  const { t } = useTranslation('stock');
  const { t: tc } = useTranslation();
  const online = useOnlineStatus();
  const money = useMoney();
  const getErrorMessage = useErrorMessage();
  const { role } = useCurrentUser();
  const categories = useProductCategories();
  const units = useUnits();
  const [formError, setFormError] = useState<string | null>(null);
  // Les unités sont chargées avant l'affichage du formulaire (voir plus haut)
  const schema = useMemo(() => createProductSchema(t, tc, units.data ?? []), [t, tc, units.data]);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({ resolver: zodResolver(schema), defaultValues });
  const [unitId, salePrice, purchasePrice] = useWatch({
    control,
    name: ['unitId', 'salePrice', 'purchasePrice'],
  });
  const selectedUnit = units.data?.find((unit) => unit.id === unitId);
  const unitName = selectedUnit?.name ?? '';
  // Pas d'unité choisie : virgule permise, l'unité choisie ensuite revalide à l'envoi
  const quantityMode = quantityInputMode(selectedUnit?.allowDecimals ?? true);
  // Marge : administrateur seulement, même si le gestionnaire voit les deux prix
  const margin =
    can(role, 'margins.view') && access.canSeeSalePrice && access.canSeePurchasePrice
      ? marginPreview(salePrice, purchasePrice)
      : null;

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await onSubmit(values);
    } catch (error) {
      applyFieldErrors(error, setError, PRODUCT_FORM_FIELDS);
      setFormError(getErrorMessage(error));
    }
  });

  const unitSuffix = unitName ? (
    <span className="pr-3.5 text-sm font-semibold text-text-secondary">{unitName}</span>
  ) : undefined;

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-5">
      {formError && <Alert tone="danger">{formError}</Alert>}

      <FormSection title={t('form.sections.identity')}>
        <TextField
          label={t('form.reference')}
          placeholder={t('form.referencePlaceholder')}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          error={errors.reference?.message}
          {...register('reference')}
        />
        <TextField
          label={t('form.barcode')}
          autoComplete="off"
          spellCheck={false}
          error={errors.barcode?.message}
          {...register('barcode')}
        />
        <TextField
          label={t('form.name')}
          className="md:col-span-2"
          autoComplete="off"
          error={errors.name?.message}
          {...register('name')}
        />
        <SelectField
          label={t('form.category')}
          placeholder={t('form.categoryNone')}
          options={(categories.data ?? []).map((category) => ({ value: category.id, label: category.name }))}
          error={errors.categoryId?.message}
          {...register('categoryId')}
        />
        <SelectField
          label={t('form.unit')}
          placeholder={t('form.unitPlaceholder')}
          options={(units.data ?? []).map((unit) => ({ value: unit.id, label: unit.name }))}
          error={errors.unitId?.message}
          {...register('unitId')}
        />
        <TextareaField
          label={t('form.description')}
          className="md:col-span-2"
          rows={3}
          error={errors.description?.message}
          {...register('description')}
        />
      </FormSection>

      {(access.canSeePurchasePrice || access.canSeeSalePrice || vatSubject) && (
        <FormSection title={t('form.sections.prices')}>
          {access.canSeePurchasePrice && (
            <Controller
              control={control}
              name="purchasePrice"
              render={({ field }) => (
                <MoneyInput
                  label={t('form.purchasePrice')}
                  name={field.name}
                  ref={field.ref}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  decimals={money.decimals}
                  suffix={money.suffix}
                  error={errors.purchasePrice?.message}
                />
              )}
            />
          )}
          {access.canSeeSalePrice && (
            <Controller
              control={control}
              name="salePrice"
              render={({ field }) => (
                <MoneyInput
                  label={t('form.salePrice')}
                  name={field.name}
                  ref={field.ref}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  decimals={money.decimals}
                  suffix={money.suffix}
                  error={errors.salePrice?.message}
                  hint={
                    margin
                      ? margin.rateTenths === null
                        ? undefined
                        : t('form.margin', {
                            amount: money.format(margin.amount),
                            rate: formatRateTenths(margin.rateTenths),
                          })
                      : undefined
                  }
                />
              )}
            />
          )}
          {vatSubject && (
            <TextField
              label={t('form.vatRate')}
              inputMode="decimal"
              autoComplete="off"
              hint={t('form.vatRateHint')}
              inputClassName="text-right tabular-nums"
              endAdornment={<span className="pr-3.5 text-sm font-semibold text-text-secondary">%</span>}
              error={errors.vatRate?.message}
              {...register('vatRate')}
            />
          )}
        </FormSection>
      )}

      <FormSection title={t('form.sections.stock')}>
        <TextField
          label={t('form.alertThreshold')}
          inputMode={quantityMode}
          autoComplete="off"
          hint={t('form.alertThresholdHint')}
          inputClassName="text-right tabular-nums"
          endAdornment={unitSuffix}
          error={errors.alertThreshold?.message}
          {...register('alertThreshold')}
        />
        {mode === 'create' && (
          <TextField
            label={t('form.initialStock')}
            inputMode={quantityMode}
            autoComplete="off"
            hint={t('form.initialStockHint')}
            inputClassName="text-right tabular-nums"
            endAdornment={unitSuffix}
            error={errors.initialStock?.message}
            {...register('initialStock')}
          />
        )}
      </FormSection>

      <div className="flex flex-col-reverse gap-2 md:flex-row md:justify-end">
        <ButtonLink to={cancelHref} variant="secondary">
          {t('form.cancel')}
        </ButtonLink>
        <Button type="submit" loading={submitting || isSubmitting} disabled={!online}>
          {mode === 'create' ? t('form.submitCreate') : t('form.submitEdit')}
        </Button>
      </div>
    </form>
  );
}
