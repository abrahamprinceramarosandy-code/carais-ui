import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { api } from '@/shared/api/client';
import { unwrap } from '@/shared/api/errors';
import { applyFieldErrors } from '@/shared/api/form-errors';
import { QUERY_ROOTS } from '@/shared/api/query-roots';
import type { components } from '@/shared/api/schema';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { useMoney } from '@/shared/hooks/useMoney';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { useUnits } from '@/shared/reference/queries';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { MoneyInput } from '@/shared/ui/MoneyInput';
import { SelectField } from '@/shared/ui/SelectField';
import { Skeleton } from '@/shared/ui/Skeleton';
import { TextField } from '@/shared/ui/TextField';
import { notify } from '@/shared/ui/toast';
import {
  createQuickProductSchema,
  EMPTY_QUICK_PRODUCT,
  QUICK_PRODUCT_FIELDS,
  type QuickProductInput,
  type QuickProductValues,
  toQuickProductPayload,
} from './quick-product-schema';

export type CreatedProduct = components['schemas']['ProductDto'];

function useQuickCreateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: QuickProductInput) => unwrap(api.POST('/api/v1/products', { body })),
    // Listes du module Stock (clé racine « stock », sans import de la feature) ; les listes d'options du
    // document appelant sont rafraîchies par l'appelant
    onSuccess: () => queryClient.invalidateQueries({ queryKey: QUERY_ROOTS.stock }),
  });
}

interface QuickProductFormProps {
  onCreated: (product: CreatedProduct) => void;
  onCancel: () => void;
}

/** Produit créé sans quitter le document : nom, référence, unité et prix ; le reste dans la fiche produit. */
export function QuickProductForm({ onCreated, onCancel }: QuickProductFormProps) {
  const { t } = useTranslation();
  const { role } = useCurrentUser();
  const online = useOnlineStatus();
  const money = useMoney();
  const getErrorMessage = useErrorMessage();
  const units = useUnits();
  const create = useQuickCreateProduct();
  const schema = useMemo(() => createQuickProductSchema(t), [t]);
  const [formError, setFormError] = useState<string | null>(null);
  const access = {
    sale: can(role, 'stock.viewSalePrice'),
    purchase: can(role, 'stock.viewPurchasePrice'),
  };
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<QuickProductValues>({ resolver: zodResolver(schema), defaultValues: EMPTY_QUICK_PRODUCT });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const product = await create.mutateAsync(toQuickProductPayload(values, access));
      notify.success(t('quickProduct.created', { name: product.name }));
      onCreated(product);
    } catch (error) {
      if (!applyFieldErrors(error, setError, QUICK_PRODUCT_FIELDS)) setFormError(getErrorMessage(error));
    }
  });

  if (units.isPending) {
    return (
      <div aria-busy className="flex flex-col gap-4">
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} className="h-16 w-full rounded-control" />
        ))}
      </div>
    );
  }
  if (units.isError) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-sm text-danger-fg">{t('quickProduct.unitsError')}</p>
        <Button variant="secondary" size="sm" onClick={() => void units.refetch()}>
          {t('actions.retry')}
        </Button>
      </div>
    );
  }

  const priceField = (name: 'salePrice' | 'purchasePrice') => (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <MoneyInput
          label={t(`quickProduct.${name}`)}
          name={field.name}
          ref={field.ref}
          value={field.value}
          onChange={field.onChange}
          onBlur={field.onBlur}
          decimals={money.decimals}
          suffix={money.suffix}
          error={errors[name]?.message}
        />
      )}
    />
  );

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-5">
      {formError && <Alert tone="danger">{formError}</Alert>}
      <TextField
        label={t('quickProduct.name')}
        autoComplete="off"
        error={errors.name?.message}
        {...register('name')}
      />
      <div className="grid gap-4 md:grid-cols-2">
        <TextField
          label={t('quickProduct.reference')}
          placeholder={t('quickProduct.referencePlaceholder')}
          autoComplete="off"
          error={errors.reference?.message}
          {...register('reference')}
        />
        <SelectField
          label={t('quickProduct.unit')}
          placeholder={t('quickProduct.unitPlaceholder')}
          options={units.data.map((unit) => ({ value: unit.id, label: unit.name }))}
          error={errors.unitId?.message}
          {...register('unitId')}
        />
      </div>
      {(access.sale || access.purchase) && (
        <div className="flex flex-col gap-2">
          <div className="grid gap-4 md:grid-cols-2">
            {access.sale && priceField('salePrice')}
            {access.purchase && priceField('purchasePrice')}
          </div>
          <p className="text-sm text-text-secondary">{t('quickProduct.pricesHint')}</p>
        </div>
      )}
      <div className="flex flex-col-reverse gap-2 md:flex-row md:justify-end">
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          {t('quickProduct.cancel')}
        </Button>
        <Button type="submit" loading={isSubmitting} disabled={!online}>
          {t('quickProduct.submit')}
        </Button>
      </div>
    </form>
  );
}

/** Lien « Créer un produit » sous les résultats d'une recherche de produit. */
export function QuickProductLink({ onClick }: { onClick: () => void }) {
  const { t } = useTranslation();
  return (
    <p className="flex flex-wrap items-center gap-x-1 text-sm text-text-secondary">
      {t('quickProduct.createHint')}
      <button
        type="button"
        className="inline-flex min-h-11 items-center rounded-item font-semibold text-brand underline-offset-4 transition-colors hover:text-brand-dark hover:underline"
        onClick={onClick}
      >
        {t('quickProduct.createLink')}
      </button>
    </p>
  );
}
