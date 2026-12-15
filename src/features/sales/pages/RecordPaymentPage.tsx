import { zodResolver } from '@hookform/resolvers/zod';
import { Lock } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useMoney } from '@/shared/hooks/useMoney';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { todayIsoDate } from '@/shared/lib/format/date';
import { offeredPaymentMethods, type PaymentMethod } from '@/shared/lib/payment-methods';
import { Alert } from '@/shared/ui/Alert';
import { BackLink } from '@/shared/ui/BackLink';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { Card } from '@/shared/ui/Card';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { FilterChip } from '@/shared/ui/FilterChip';
import { FormSkeleton } from '@/shared/ui/FormSkeleton';
import { MoneyInput } from '@/shared/ui/MoneyInput';
import { PageTitle } from '@/shared/ui/PageTitle';
import { TextareaField } from '@/shared/ui/TextareaField';
import { TextField } from '@/shared/ui/TextField';
import { notify } from '@/shared/ui/toast';
import { useRecordPayment } from '../api/mutations';
import { useAcceptedPaymentMethods, useInvoice } from '../api/queries';
import type { Invoice } from '../api/types';
import { DocumentNotFound } from '../components/DocumentNotFound';
import { PaymentMethodChoice } from '../components/PaymentMethodChoice';
import { isDocumentNotFound } from '../lib/document-errors';
import { invoiceActions } from '../lib/document-status';
import {
  applyPaymentFieldErrors,
  createPaymentSchema,
  isMobileMoney,
  type PaymentFormValues,
  referenceRequired,
  toPaymentPayload,
} from '../schemas/payment-schema';

interface PaymentFormProps {
  invoice: Invoice;
  /** Moyens acceptés par l'entreprise (Paramètres > Factures), dans l'ordre habituel. */
  methods: readonly PaymentMethod[];
}

function PaymentForm({ invoice, methods }: PaymentFormProps) {
  const { t } = useTranslation('sales');
  const { t: tc } = useTranslation();
  const navigate = useNavigate();
  const online = useOnlineStatus();
  const money = useMoney();
  const getErrorMessage = useErrorMessage();
  const record = useRecordPayment(invoice.id);
  const [formError, setFormError] = useState<string | null>(null);
  const today = todayIsoDate();
  const schema = useMemo(
    () => createPaymentSchema(t, invoice.balanceDue, today, money.format),
    [t, invoice.balanceDue, today, money.format],
  );
  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<PaymentFormValues>({
    resolver: zodResolver(schema),
    // Par défaut le client règle tout le reste (« Tout payer »)
    defaultValues: {
      amount: invoice.balanceDue,
      method: methods[0] ?? 'CASH',
      reference: '',
      paymentDate: today,
      note: '',
    },
  });
  const [amount, method] = useWatch({ control, name: ['amount', 'method'] });
  const number = invoice.number ?? '';
  const detailHref = `/ventes/factures/${invoice.id}`;
  const methodLabel = tc(`paymentMethods.${method}`);
  const referenceLabel = isMobileMoney(method)
    ? t('payments.record.referenceMobile', { method: methodLabel })
    : method === 'CHEQUE'
      ? t('payments.record.referenceCheque')
      : t('payments.record.referenceOther');

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await record.mutateAsync(toPaymentPayload(values));
      notify.success(t('payments.record.recorded', { amount: money.format(values.amount) }));
      void navigate(detailHref, { replace: true });
    } catch (error) {
      setFormError(applyPaymentFieldErrors(error, setError) ? null : getErrorMessage(error));
    }
  });

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-5">
      <Card className="flex items-start justify-between gap-3 p-4 md:p-5">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-lg font-bold text-text">{invoice.customer.name}</span>
          <span className="text-sm text-text-secondary tabular-nums">
            {t('payments.record.summary', { number, amount: money.format(invoice.balanceDue) })}
          </span>
        </div>
        {invoice.isOverdue && (
          <span className="shrink-0 rounded-pill bg-danger-bg px-2.5 py-1 text-sm font-semibold text-danger-fg">
            {t('payments.record.overdue', { count: invoice.daysOverdue })}
          </span>
        )}
      </Card>

      {formError && <Alert tone="danger">{formError}</Alert>}

      <div className="flex flex-col gap-3">
        <Controller
          control={control}
          name="amount"
          render={({ field }) => (
            <MoneyInput
              label={t('payments.record.amount')}
              name={field.name}
              ref={field.ref}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              decimals={money.decimals}
              suffix={money.suffix}
              large
              error={errors.amount?.message}
            />
          )}
        />
        <div className="flex flex-wrap gap-2">
          <FilterChip
            className="h-11"
            active={amount === invoice.balanceDue}
            onClick={() => {
              setValue('amount', invoice.balanceDue, { shouldValidate: true });
            }}
          >
            {t('payments.record.all')}
          </FilterChip>
          <FilterChip
            className="h-11"
            active={amount !== invoice.balanceDue}
            onClick={() => {
              setValue('amount', null);
              setFocus('amount');
            }}
          >
            {t('payments.record.part')}
          </FilterChip>
        </div>
      </div>

      <Controller
        control={control}
        name="method"
        render={({ field }) => (
          <PaymentMethodChoice
            name={field.name}
            methods={methods}
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />

      <TextField
        label={referenceLabel}
        placeholder={isMobileMoney(method) ? t('payments.record.referencePlaceholder') : undefined}
        autoComplete="off"
        required={referenceRequired(method)}
        error={errors.reference?.message}
        {...register('reference')}
      />

      <div className="grid gap-5 md:grid-cols-2">
        <TextField
          label={t('payments.record.date')}
          type="date"
          compact
          max={today}
          error={errors.paymentDate?.message}
          {...register('paymentDate')}
        />
        <TextareaField
          label={t('payments.record.note')}
          rows={2}
          className="md:col-span-2"
          {...register('note')}
        />
      </div>

      <Button type="submit" fullWidth loading={isSubmitting} disabled={!online}>
        {t('payments.record.submit')}
      </Button>
    </form>
  );
}

/** « Encaisser un paiement » : paiement total ou partiel d'une facture validée. */
export default function RecordPaymentPage() {
  const { t } = useTranslation('sales');
  const { id = '' } = useParams();
  const getErrorMessage = useErrorMessage();
  const invoice = useInvoice(id);
  // Attendue avant le formulaire (mode proposé par défaut) ; refusée au rôle : les 7 moyens
  const accepted = useAcceptedPaymentMethods();
  const detailHref = `/ventes/factures/${id}`;

  let content;
  if (invoice.isPending || accepted.isPending) content = <FormSkeleton />;
  else if (isDocumentNotFound(invoice.error)) {
    content = (
      <DocumentNotFound
        title={t('invoices.detail.notFound.title')}
        description={t('invoices.detail.notFound.description')}
        backLabel={t('invoices.detail.notFound.back')}
        backTo="/ventes/factures"
      />
    );
  } else if (invoice.isError) {
    content = (
      <ErrorState
        title={t('invoices.detail.error')}
        message={getErrorMessage(invoice.error)}
        onRetry={() => void invoice.refetch()}
        retrying={invoice.isRefetching}
      />
    );
  } else if (!invoiceActions(invoice.data).pay) {
    content = (
      <Card>
        <EmptyState
          icon={Lock}
          title={t('payments.record.notPayable.title')}
          description={t('payments.record.notPayable.description')}
          action={
            <ButtonLink to={detailHref} variant="secondary">
              {t('payments.record.notPayable.back')}
            </ButtonLink>
          }
        />
      </Card>
    );
  } else content = <PaymentForm invoice={invoice.data} methods={offeredPaymentMethods(accepted.data)} />;

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col">
      <PageTitle title={t('payments.record.title')} />
      <BackLink to={detailHref} label={t('payments.record.back', { number: invoice.data?.number ?? '' })} />
      <h1 className="mb-5 text-2xl font-bold tracking-tight text-text md:text-title">
        {t('payments.record.title')}
      </h1>
      {content}
    </div>
  );
}
