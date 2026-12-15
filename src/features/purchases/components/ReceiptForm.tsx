import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { applyFieldErrors } from '@/shared/api/form-errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { cn } from '@/shared/lib/cn';
import { todayIsoDate } from '@/shared/lib/format/date';
import { addQuantities, parseQuantityInput } from '@/shared/lib/quantity-input';
import { useUnitByName } from '@/shared/reference/queries';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { Card } from '@/shared/ui/Card';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { TextareaField } from '@/shared/ui/TextareaField';
import { TextField } from '@/shared/ui/TextField';
import { usePurchaseProducts } from '../api/queries';
import { quantityText } from '../schemas/price-request-schema';
import {
  createReceiptSchema,
  type ReceiptFormValues,
  type ReceiptLineChoice,
} from '../schemas/receipt-schema';
import { ReceiptRow } from './ReceiptRow';
import { ReceiptStockPreview } from './ReceiptStockPreview';

export type ReceiptSubmit = 'draft' | 'validate';

interface ReceiptFormProps {
  choices: readonly ReceiptLineChoice[];
  defaultValues: ReceiptFormValues;
  cancelHref: string;
  /** Lève une ApiError en cas d'échec. « validate » : enregistrer puis valider (entrée en stock). */
  onSubmit: (values: ReceiptFormValues, mode: ReceiptSubmit) => Promise<void>;
}

const parsed = (text: string | undefined) => {
  const value = parseQuantityInput(text ?? '');
  return value.ok ? value.value : null;
};

/**
 * Réception de marchandise : on compte ce que le camion a vraiment livré, on voit ce qui
 * entre en stock, puis on valide. La validation est définitive (confirmation).
 */
export function ReceiptForm({ choices, defaultValues, cancelHref, onSubmit }: ReceiptFormProps) {
  const { t } = useTranslation('purchases');
  const { t: tc } = useTranslation();
  const unitByName = useUnitByName();
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const today = todayIsoDate();
  const schema = useMemo(
    () => createReceiptSchema(t, today, choices, { tc, unitOf: unitByName }),
    [t, today, choices, tc, unitByName],
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<ReceiptFormValues | null>(null);
  const [submitting, setSubmitting] = useState<ReceiptSubmit | null>(null);
  const products = usePurchaseProducts(choices.map((choice) => choice.productId));
  const stock = new Map(
    products.flatMap((query) => (query.data ? [[query.data.id, query.data.stockQuantity] as const] : [])),
  );
  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    setError,
    formState: { errors },
  } = useForm<ReceiptFormValues>({ resolver: zodResolver(schema), defaultValues });
  const quantities = useWatch({ control, name: 'quantities' });
  const received = choices.map((_, index) => parsed(quantities[index]));
  const missing = choices.filter((choice, index) => {
    const value = received[index];
    return value !== null && value !== undefined && value < choice.expected;
  }).length;

  const save = async (values: ReceiptFormValues, mode: ReceiptSubmit) => {
    setFormError(null);
    setSubmitting(mode);
    try {
      await onSubmit(values, mode);
    } catch (error) {
      setFormError(
        applyFieldErrors(error, setError, ['receivedDate', 'notes']) ? null : getErrorMessage(error),
      );
    } finally {
      setSubmitting(null);
      setConfirming(null);
    }
  };

  // − / + : entre 0 et le reste à recevoir (au-delà, l'API refuse la réception)
  const step = (index: number, delta: number) => {
    const max = choices[index]?.expected ?? 0;
    const current = parsed(getValues(`quantities.${index}`)) ?? 0;
    const next = Math.min(max, Math.max(0, addQuantities(current, delta)));
    setValue(`quantities.${index}`, quantityText(next), { shouldValidate: true });
  };
  // Aperçu du stock : une quantité au-delà du reste n'entrera pas (erreur sur la ligne)
  const accepted = received.map((value, index) => {
    const choice = choices[index];
    return value !== null && choice && value <= choice.expected ? value : null;
  });
  const over = received.filter((value, index) => {
    const choice = choices[index];
    return value !== null && choice !== undefined && value > choice.expected;
  }).length;
  let summary: string;
  if (over > 0) summary = t('receipts.form.overSummary', { count: over });
  else if (missing > 0) summary = t('receipts.form.missingSummary', { count: missing });
  else summary = t('receipts.form.completeSummary');

  return (
    <form
      noValidate
      onSubmit={(event) => {
        void handleSubmit((values) => {
          setConfirming(values);
        })(event);
      }}
      className="grid grid-cols-1 gap-4 xl:grid-cols-3"
    >
      <Card className="overflow-hidden xl:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4 md:px-5">
          <h2 className="text-md font-semibold text-text">{t('receipts.form.products')}</h2>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              choices.forEach((choice, index) => {
                setValue(`quantities.${index}`, quantityText(choice.expected), { shouldValidate: true });
              });
            }}
          >
            {t('receipts.form.allReceived')}
          </Button>
        </div>
        <div
          aria-hidden
          className="mt-3 hidden grid-cols-12 gap-3 border-b border-border-subtle px-5 pb-2 text-xs font-medium text-text-secondary md:grid"
        >
          <span className="col-span-5">{t('receipts.form.columns.product')}</span>
          <span className="col-span-2 text-right">{t('receipts.form.columns.ordered')}</span>
          <span className="col-span-3">{t('receipts.form.columns.received')}</span>
          <span className="col-span-2">{t('receipts.form.columns.control')}</span>
        </div>
        <ul
          aria-label={t('receipts.form.productsCaption')}
          className="mt-3 divide-y divide-border-subtle border-t border-border-subtle md:mt-0 md:border-t-0"
        >
          {choices.map((choice, index) => (
            <ReceiptRow
              key={choice.purchaseOrderLineId}
              choice={choice}
              index={index}
              stockBefore={stock.get(choice.productId) ?? null}
              received={received[index] ?? null}
              error={errors.quantities?.[index]?.message}
              register={register}
              allowDecimals={unitByName(choice.unit)?.allowDecimals ?? true}
              onStep={(delta) => {
                step(index, delta);
              }}
            />
          ))}
        </ul>
        <div className="flex flex-col gap-4 border-t border-border-subtle p-4 md:p-5">
          {errors.quantities?.message || errors.quantities?.root?.message ? (
            <p className="text-sm text-danger-fg">
              {errors.quantities.message ?? errors.quantities.root?.message}
            </p>
          ) : null}
          <TextField
            label={t('receipts.form.receivedDate')}
            type="date"
            max={today}
            className="md:max-w-56"
            error={errors.receivedDate?.message}
            {...register('receivedDate')}
          />
          <TextareaField
            label={t('receipts.form.notes')}
            placeholder={t('receipts.form.notesPlaceholder')}
            error={errors.notes?.message}
            {...register('notes')}
          />
        </div>
      </Card>

      <Card className="flex h-fit flex-col gap-4 p-4 md:p-5 xl:sticky xl:top-4">
        <h2 className="text-md font-semibold text-text">{t('receipts.form.stockTitle')}</h2>
        {formError && <Alert tone="danger">{formError}</Alert>}
        <ReceiptStockPreview choices={choices} received={accepted} stock={stock} />
        <p
          className={cn(
            'border-t border-border-subtle pt-3 text-sm',
            over > 0 ? 'text-danger-fg' : 'text-text-secondary',
          )}
        >
          {summary}
        </p>
        <Button type="submit" loading={submitting === 'validate'} disabled={!online || submitting !== null}>
          {t('receipts.form.validate')}
        </Button>
        <Button
          variant="secondary"
          loading={submitting === 'draft'}
          disabled={!online || submitting !== null}
          onClick={() => {
            void handleSubmit((values) => save(values, 'draft'))();
          }}
        >
          {t('receipts.form.saveDraft')}
        </Button>
        <ButtonLink to={cancelHref} variant="ghost">
          {t('receipts.form.cancel')}
        </ButtonLink>
      </Card>

      <ConfirmDialog
        open={confirming !== null}
        onOpenChange={(open) => {
          if (!open) setConfirming(null);
        }}
        title={t('receipts.form.confirm.title')}
        message={t('receipts.form.confirm.message')}
        confirmLabel={t('receipts.form.confirm.confirm')}
        pending={submitting === 'validate'}
        onConfirm={() => {
          if (confirming) void save(confirming, 'validate');
        }}
      />
    </form>
  );
}
