import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { applyFieldErrors } from '@/shared/api/form-errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { Checkbox } from '@/shared/ui/Checkbox';
import { Modal } from '@/shared/ui/Modal';
import { TextField } from '@/shared/ui/TextField';
import { notify } from '@/shared/ui/toast';
import { useCreatePaymentTerm, useUpdatePaymentTerm } from '../api/mutations';
import type { PaymentTerm } from '../api/types';
import { PAYMENT_TERM_DAYS_MAX, PAYMENT_TERM_LABEL_MAX } from '../lib/payment-term';
import {
  createPaymentTermSchema,
  EMPTY_PAYMENT_TERM,
  PAYMENT_TERM_FIELDS,
  type PaymentTermFormValues,
  paymentTermToFormValues,
  toPaymentTermPayload,
} from '../schemas/payment-term-schema';
import { usePaymentTermRuleLabel } from '../hooks/usePaymentTermRuleLabel';

function PaymentTermForm({ term, onDone }: { term: PaymentTerm | null; onDone: () => void }) {
  const { t } = useTranslation('settings');
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const ruleLabel = usePaymentTermRuleLabel();
  const create = useCreatePaymentTerm();
  const update = useUpdatePaymentTerm();
  const [formError, setFormError] = useState<string | null>(null);
  const schema = useMemo(() => createPaymentTermSchema(t), [t]);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PaymentTermFormValues>({
    resolver: zodResolver(schema),
    defaultValues: term ? paymentTermToFormValues(term) : EMPTY_PAYMENT_TERM,
  });
  const [days, endOfMonth] = useWatch({ control, name: ['days', 'endOfMonth'] });
  const validDays = Number.isInteger(days) && days >= 0 && days <= PAYMENT_TERM_DAYS_MAX;

  const submit = handleSubmit(async (values) => {
    const body = toPaymentTermPayload(values);
    setFormError(null);
    try {
      if (term) await update.mutateAsync({ id: term.id, body });
      else await create.mutateAsync(body);
      notify.success(t('paymentTerms.saved'));
      onDone();
    } catch (error) {
      setFormError(applyFieldErrors(error, setError, PAYMENT_TERM_FIELDS) ? null : getErrorMessage(error));
    }
  });

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-5">
      {formError && <Alert tone="danger">{formError}</Alert>}
      <TextField
        label={t('paymentTerms.form.label')}
        placeholder={t('paymentTerms.form.labelPlaceholder')}
        maxLength={PAYMENT_TERM_LABEL_MAX}
        autoComplete="off"
        error={errors.label?.message}
        {...register('label')}
      />
      <TextField
        label={t('paymentTerms.form.days')}
        hint={t('paymentTerms.form.daysHint')}
        type="number"
        inputMode="numeric"
        min={0}
        max={PAYMENT_TERM_DAYS_MAX}
        step={1}
        className="md:max-w-48"
        error={errors.days?.message}
        {...register('days', { valueAsNumber: true })}
      />
      <div className="flex flex-col">
        <Checkbox label={t('paymentTerms.form.endOfMonth')} {...register('endOfMonth')} />
        {/* La condition par défaut ne se retire qu'en en choisissant une autre */}
        <Checkbox
          label={t('paymentTerms.form.isDefault')}
          disabled={term?.isDefault === true || term?.isActive === false}
          {...register('isDefault')}
        />
      </div>
      {validDays && (
        <p className="rounded-control bg-surface-alt px-4 py-3 text-sm text-text-secondary">
          {t('paymentTerms.form.preview', { rule: ruleLabel({ days, endOfMonth }) })}
        </p>
      )}
      <div className="flex flex-col-reverse gap-2 md:flex-row md:justify-end">
        <Button variant="secondary" onClick={onDone} disabled={isSubmitting}>
          {t('paymentTerms.form.cancel')}
        </Button>
        <Button type="submit" loading={isSubmitting} disabled={!online}>
          {t('paymentTerms.form.submit')}
        </Button>
      </div>
    </form>
  );
}

interface PaymentTermDialogProps {
  open: boolean;
  /** null = nouvelle condition. */
  term: PaymentTerm | null;
  onOpenChange: (open: boolean) => void;
}

export function PaymentTermDialog({ open, term, onOpenChange }: PaymentTermDialogProps) {
  const { t } = useTranslation('settings');
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={term ? t('paymentTerms.form.editTitle') : t('paymentTerms.form.addTitle')}
    >
      {open && (
        <PaymentTermForm
          key={term?.id ?? 'new'}
          term={term}
          onDone={() => {
            onOpenChange(false);
          }}
        />
      )}
    </Modal>
  );
}
