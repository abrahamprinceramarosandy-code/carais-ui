import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { applyFieldErrors } from '@/shared/api/form-errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useMoney } from '@/shared/hooks/useMoney';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { previewLine } from '@/shared/lib/calc/document-totals';
import { formatQuantityWithUnit } from '@/shared/lib/format/quantity';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';
import { MoneyInput } from '@/shared/ui/MoneyInput';
import { TextareaField } from '@/shared/ui/TextareaField';
import { TextField } from '@/shared/ui/TextField';
import { notify } from '@/shared/ui/toast';
import { useRecordOffer } from '../api/mutations';
import type { PriceRequestLine, PriceRequestSupplier } from '../api/types';
import {
  createOfferSchema,
  type OfferFormValues,
  offerToFormValues,
  toOfferPayload,
} from '../schemas/offer-schema';
import { vatContext } from '@/shared/lib/vat-context';
import { useCurrentUser } from '@/shared/auth/session';

interface OfferFormProps {
  requestId: string;
  lines: readonly PriceRequestLine[];
  offer: PriceRequestSupplier;
  onDone: () => void;
}

function OfferForm({ requestId, lines, offer, onDone }: OfferFormProps) {
  const { t } = useTranslation('purchases');
  const { company } = useCurrentUser();
  const online = useOnlineStatus();
  const money = useMoney();
  const getErrorMessage = useErrorMessage();
  const record = useRecordOffer(requestId);
  const schema = useMemo(() => createOfferSchema(t), [t]);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<OfferFormValues>({
    resolver: zodResolver(schema),
    defaultValues: offerToFormValues(lines, offer),
  });
  const prices = useWatch({ control, name: 'prices' });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await record.mutateAsync({ supplierId: offer.supplier.id, body: toOfferPayload(lines, values) });
      notify.success(t('offers.saved', { name: offer.supplier.name }));
      onDone();
    } catch (error) {
      setFormError(
        applyFieldErrors(error, setError, ['prices', 'deliveryDays', 'conditions'])
          ? null
          : getErrorMessage(error),
      );
    }
  });

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-5">
      <p className="text-sm text-text-secondary">{t('offers.intro')}</p>
      {formError && <Alert tone="danger">{formError}</Alert>}
      <ul className="flex flex-col gap-4">
        {lines.map((line, index) => {
          const price = prices[index] ?? null;
          const total =
            price === null
              ? null
              : previewLine({ quantity: line.quantity, unitPrice: price, discount: null }).subtotal;
          return (
            <li key={line.id} className="flex flex-col gap-1">
              <Controller
                control={control}
                name={`prices.${index}`}
                render={({ field }) => (
                  <MoneyInput
                    label={t('offers.unitPrice', {
                      product: line.product.name,
                      context: vatContext(company.vatSubject),
                    })}
                    hint={formatQuantityWithUnit(line.quantity, line.product.unit)}
                    name={field.name}
                    ref={field.ref}
                    value={field.value ?? null}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    decimals={money.decimals}
                    suffix={money.suffix}
                  />
                )}
              />
              {total !== null && (
                <span className="text-sm text-text-secondary tabular-nums">
                  {t('offers.lineTotal', { amount: money.format(total) })}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {errors.prices?.message || errors.prices?.root?.message ? (
        <p className="text-sm text-danger-fg">{errors.prices.message ?? errors.prices.root?.message}</p>
      ) : null}
      <TextField
        label={t('offers.deliveryDays')}
        hint={t('offers.deliveryDaysHint')}
        inputMode="numeric"
        autoComplete="off"
        className="md:max-w-56"
        error={errors.deliveryDays?.message}
        {...register('deliveryDays')}
      />
      <TextareaField
        label={t('offers.conditions')}
        placeholder={t('offers.conditionsPlaceholder')}
        error={errors.conditions?.message}
        {...register('conditions')}
      />
      <div className="flex flex-col-reverse gap-2 md:flex-row md:justify-end">
        <Button variant="secondary" onClick={onDone} disabled={isSubmitting}>
          {t('offers.cancel')}
        </Button>
        <Button type="submit" loading={isSubmitting} disabled={!online}>
          {t('offers.save')}
        </Button>
      </div>
    </form>
  );
}

interface OfferDialogProps {
  requestId: string;
  lines: readonly PriceRequestLine[];
  /** Fournisseur dont on saisit la réponse ; null = fenêtre fermée. */
  offer: PriceRequestSupplier | null;
  onClose: () => void;
}

/** Réponse d'un fournisseur : prix unitaire HT par produit (vide = non proposé), délai, conditions. */
export function OfferDialog({ requestId, lines, offer, onClose }: OfferDialogProps) {
  const { t } = useTranslation('purchases');
  return (
    <Modal
      open={offer !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={t('offers.title', { name: offer?.supplier.name ?? '' })}
    >
      {offer && (
        <OfferForm
          key={offer.supplier.id}
          requestId={requestId}
          lines={lines}
          offer={offer}
          onDone={onClose}
        />
      )}
    </Modal>
  );
}
