import { zodResolver } from '@hookform/resolvers/zod';
import { TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { applyFieldErrors } from '@/shared/api/form-errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { formatQuantity, formatQuantityWithUnit } from '@/shared/lib/format/quantity';
import { parseQuantityInput, quantityInputMode } from '@/shared/lib/quantity-input';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { Card } from '@/shared/ui/Card';
import { TextareaField } from '@/shared/ui/TextareaField';
import { TextField } from '@/shared/ui/TextField';
import { useProductsByIds } from '../api/queries';
import {
  createDeliverySchema,
  type DeliveryFormValues,
  type DeliveryLineChoice,
} from '../schemas/delivery-schema';

interface DeliveryQuantitiesFormProps {
  choices: readonly DeliveryLineChoice[];
  defaultValues: DeliveryFormValues;
  submitLabel: string;
  cancelHref: string;
  /** Lève une ApiError en cas d'échec (422 « il reste 3 à livrer », stock…). */
  onSubmit: (values: DeliveryFormValues) => Promise<void>;
}

/**
 * Quantités livrées par ligne de commande (livraison partielle possible), avec le stock disponible :
 * l'API refuse la validation d'un BL si le stock manque, on prévient dès la saisie.
 */
export function DeliveryQuantitiesForm({
  choices,
  defaultValues,
  submitLabel,
  cancelHref,
  onSubmit,
}: DeliveryQuantitiesFormProps) {
  const { t } = useTranslation('sales');
  const { t: tc } = useTranslation();
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const [formError, setFormError] = useState<string | null>(null);
  const products = useProductsByIds(
    choices.flatMap((choice) => (choice.productId ? [choice.productId] : [])),
  );
  const stock = new Map(
    products.flatMap((query) => (query.data ? [[query.data.id, query.data] as const] : [])),
  );
  // Recréé à chaque rendu : suit les produits chargés (unité entière ou non) ; React Hook Form prend le dernier
  const schema = createDeliverySchema(t, choices, { tc, unitOf: (productId) => stock.get(productId)?.unit });
  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<DeliveryFormValues>({ resolver: zodResolver(schema), defaultValues });
  const quantities = useWatch({ control, name: 'quantities' });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await onSubmit(values);
    } catch (error) {
      // Erreurs de ligne de l'API (« lines.0.quantity ») : affichées dans le bandeau, la ligne est nommée
      setFormError(
        applyFieldErrors(error, setError, ['deliveryDate', 'notes']) ? null : getErrorMessage(error),
      );
    }
  });

  const fill = (all: boolean) => {
    choices.forEach((choice, index) => {
      setValue(`quantities.${index}`, all ? String(choice.max).replace('.', ',') : '0', {
        shouldValidate: false,
      });
    });
  };

  return (
    <form
      onSubmit={(event) => void submit(event)}
      noValidate
      className="grid grid-cols-1 gap-5 xl:grid-cols-3 xl:items-start"
    >
      <div className="flex flex-col gap-5 xl:col-span-2">
        {formError && <Alert tone="danger">{formError}</Alert>}
        <Card className="flex flex-col gap-4 p-4 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-text">{t('orders.deliver.caption')}</h2>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  fill(true);
                }}
              >
                {t('orders.deliver.all')}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  fill(false);
                }}
              >
                {t('orders.deliver.none')}
              </Button>
            </div>
          </div>
          <ul className="flex flex-col divide-y divide-border-subtle">
            {choices.map((choice, index) => {
              const product = choice.productId ? stock.get(choice.productId) : undefined;
              const parsed = parseQuantityInput(quantities[index] ?? '');
              const quantity = parsed.ok ? (parsed.value ?? 0) : 0;
              const short = product !== undefined && quantity > product.stockQuantity;
              const unit = (value: number) =>
                choice.unitLabel ? formatQuantityWithUnit(value, choice.unitLabel) : formatQuantity(value);
              return (
                <li
                  key={choice.salesOrderLineId}
                  className="flex flex-col gap-2 py-3 md:flex-row md:items-start md:gap-4"
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="font-semibold text-text">{choice.description}</span>
                    <span className="text-sm text-text-secondary tabular-nums">
                      {`${t('orders.deliver.ordered')} ${unit(choice.ordered)} · ${t('orders.deliver.toDeliver')} ${unit(choice.max)}`}
                    </span>
                    {product && (
                      <span className="text-sm text-text-secondary tabular-nums">
                        {t('orders.deliver.stock', { quantity: unit(product.stockQuantity) })}
                      </span>
                    )}
                    {short && (
                      <span className="flex items-start gap-1.5 text-sm text-warning-fg">
                        <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={2} />
                        {t('orders.deliver.stockLow', { quantity: unit(product.stockQuantity) })}
                      </span>
                    )}
                  </div>
                  <TextField
                    label={t('orders.deliver.quantityFor', { name: choice.description })}
                    hideLabel
                    inputMode={quantityInputMode(
                      (choice.productId ? stock.get(choice.productId)?.unit.allowDecimals : undefined) ??
                        true,
                    )}
                    compact
                    autoComplete="off"
                    className="md:w-40"
                    inputClassName="text-right tabular-nums"
                    endAdornment={
                      choice.unitLabel ? (
                        <span className="pr-3 text-sm text-text-secondary">{choice.unitLabel}</span>
                      ) : undefined
                    }
                    error={errors.quantities?.[index]?.message}
                    {...register(`quantities.${index}`)}
                  />
                </li>
              );
            })}
          </ul>
          {errors.quantities?.root?.message && (
            <p role="alert" className="text-sm text-danger-fg">
              {errors.quantities.root.message}
            </p>
          )}
          {errors.quantities?.message && (
            <p role="alert" className="text-sm text-danger-fg">
              {errors.quantities.message}
            </p>
          )}
        </Card>
        <Card className="grid gap-5 p-4 md:grid-cols-2 md:p-6">
          <TextField
            label={t('orders.deliver.date')}
            type="date"
            compact
            error={errors.deliveryDate?.message}
            {...register('deliveryDate')}
          />
          <TextareaField
            label={t('orders.deliver.notes')}
            placeholder={t('orders.deliver.notesPlaceholder')}
            rows={2}
            className="md:col-span-2"
            error={errors.notes?.message}
            {...register('notes')}
          />
        </Card>
      </div>
      <Card className="flex flex-col gap-3 p-4 md:p-5 xl:sticky xl:top-6">
        <p className="text-sm text-text-secondary">{t('orders.deliver.hint')}</p>
        <Button type="submit" fullWidth loading={isSubmitting} disabled={!online}>
          {submitLabel}
        </Button>
        <ButtonLink to={cancelHref} variant="secondary" className="w-full">
          {t('orders.deliver.cancel')}
        </ButtonLink>
      </Card>
    </form>
  );
}
