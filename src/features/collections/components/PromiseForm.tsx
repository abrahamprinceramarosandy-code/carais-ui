import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { applyFieldErrors } from '@/shared/api/form-errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useMoney } from '@/shared/hooks/useMoney';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { todayIsoDate } from '@/shared/lib/format/date';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { MoneyInput } from '@/shared/ui/MoneyInput';
import { SelectField } from '@/shared/ui/SelectField';
import { TextField } from '@/shared/ui/TextField';
import { notify } from '@/shared/ui/toast';
import { useCreatePromise } from '../api/mutations';
import type { OpenInvoice } from '../api/types';
import { createPromiseSchema, type PromiseFormValues, toPromisePayload } from '../schemas/collection-schemas';

interface PromiseFormProps {
  customerId: string;
  /** Reste dû du client : plafond d'une promesse sur toutes ses factures. */
  balance: number;
  invoices: readonly OpenInvoice[];
}

/** « Le client promet de payer ? » : date, montant, facture facultative, commentaire. */
export function PromiseForm({ customerId, balance, invoices }: PromiseFormProps) {
  const { t } = useTranslation('collections');
  const money = useMoney();
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const create = useCreatePromise(customerId);
  const [formError, setFormError] = useState<string | null>(null);
  const today = todayIsoDate();
  const defaults: PromiseFormValues = { promisedDate: '', amount: null, invoiceId: '', comment: '' };
  const { register, control, handleSubmit, setError, reset, formState } = useForm<PromiseFormValues>({
    defaultValues: defaults,
    // Le plafond dépend de la facture choisie : schéma recalculé à chaque validation
    resolver: (values, context, options) => {
      const invoice = invoices.find((item) => item.id === values.invoiceId);
      const schema = createPromiseSchema(t, today, invoice ? invoice.balanceDue : balance, money.format);
      return zodResolver(schema)(values, context, options);
    },
  });
  const invoiceId = useWatch({ control, name: 'invoiceId' });
  const max = useMemo(
    () => invoices.find((item) => item.id === invoiceId)?.balanceDue ?? balance,
    [invoices, invoiceId, balance],
  );

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await create.mutateAsync(toPromisePayload(values));
      reset(defaults);
      notify.success(t('promise.created'));
    } catch (error) {
      setFormError(
        applyFieldErrors(error, setError, ['promisedDate', 'amount', 'invoiceId', 'comment'])
          ? null
          : getErrorMessage(error),
      );
    }
  });

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-3">
      <h3 className="text-md font-semibold text-text">{t('promise.title')}</h3>
      {formError && <Alert tone="danger">{formError}</Alert>}
      <div className="grid gap-3 md:grid-cols-2">
        <TextField
          label={t('promise.date')}
          type="date"
          compact
          min={today}
          error={formState.errors.promisedDate?.message}
          {...register('promisedDate')}
        />
        <Controller
          control={control}
          name="amount"
          render={({ field }) => (
            <MoneyInput
              label={t('promise.amount')}
              compact
              name={field.name}
              ref={field.ref}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              decimals={money.decimals}
              suffix={money.suffix}
              placeholder={money.format(max)}
              error={formState.errors.amount?.message}
            />
          )}
        />
        {invoices.length > 0 && (
          <SelectField
            className="md:col-span-2"
            label={t('promise.invoice')}
            placeholder={t('promise.allInvoices')}
            options={invoices.map((invoice) => ({
              value: invoice.id,
              label: t('promise.invoiceOption', {
                number: invoice.number ?? '',
                amount: money.format(invoice.balanceDue),
              }),
            }))}
            {...register('invoiceId')}
          />
        )}
        <TextField
          className="md:col-span-2"
          label={t('promise.comment')}
          compact
          autoComplete="off"
          {...register('comment')}
        />
      </div>
      <Button
        type="submit"
        variant="secondary"
        className="self-start"
        loading={formState.isSubmitting}
        disabled={!online}
      >
        {t('promise.submit')}
      </Button>
    </form>
  );
}
