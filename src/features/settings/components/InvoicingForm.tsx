import { zodResolver } from '@hookform/resolvers/zod';
import { useId, useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { applyFieldErrors } from '@/shared/api/form-errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { PAYMENT_METHODS } from '@/shared/lib/payment-methods';
import { Alert } from '@/shared/ui/Alert';
import { Checkbox } from '@/shared/ui/Checkbox';
import { ChoiceCards } from '@/shared/ui/ChoiceCards';
import { FormSection } from '@/shared/ui/FormSection';
import { TextareaField } from '@/shared/ui/TextareaField';
import { TextField } from '@/shared/ui/TextField';
import { notify } from '@/shared/ui/toast';
import { useUpdateCompany } from '../api/mutations';
import type { Company } from '../api/types';
import {
  companyToInvoicingValues,
  createInvoicingSchema,
  INVOICING_FIELDS,
  type InvoicingFormValues,
  toInvoicingPayload,
} from '../schemas/invoicing-schema';
import { FormActions } from './FormActions';

type VatChoice = 'no' | 'yes';

export function InvoicingForm({ company }: { company: Company }) {
  const { t } = useTranslation('settings');
  const { t: tc } = useTranslation();
  const getErrorMessage = useErrorMessage();
  const update = useUpdateCompany();
  const [formError, setFormError] = useState<string | null>(null);
  const schema = useMemo(() => createInvoicingSchema(t), [t]);
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<InvoicingFormValues>({
    resolver: zodResolver(schema),
    defaultValues: companyToInvoicingValues(company),
  });
  const vatSubject = useWatch({ control, name: 'vatSubject' });
  const methodsHintId = useId();

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const saved = await update.mutateAsync(toInvoicingPayload(values));
      reset(companyToInvoicingValues(saved));
      notify.success(t('form.saved'));
    } catch (error) {
      // Une erreur placée sous son champ n'est pas répétée en haut du formulaire
      setFormError(applyFieldErrors(error, setError, INVOICING_FIELDS) ? null : getErrorMessage(error));
    }
  });

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-5">
      {formError && <Alert tone="danger">{formError}</Alert>}

      <FormSection title={t('invoicing.vat.title')}>
        <div className="md:col-span-2">
          <Controller
            control={control}
            name="vatSubject"
            render={({ field }) => (
              <ChoiceCards<VatChoice>
                legend={t('invoicing.vat.legend')}
                hideLegend
                name={field.name}
                value={field.value ? 'yes' : 'no'}
                onChange={(choice) => {
                  field.onChange(choice === 'yes');
                }}
                options={[
                  {
                    value: 'no',
                    title: t('invoicing.vat.notSubject'),
                    description: t('invoicing.vat.notSubjectHint'),
                  },
                  {
                    value: 'yes',
                    title: t('invoicing.vat.subject'),
                    description: t('invoicing.vat.subjectHint'),
                  },
                ]}
              />
            )}
          />
        </div>
        {vatSubject && (
          <TextField
            label={t('invoicing.vat.rate')}
            hint={t('invoicing.vat.rateHint')}
            inputMode="decimal"
            autoComplete="off"
            endAdornment={
              <span className="px-3 text-md text-text-secondary">{t('invoicing.vat.rateUnit')}</span>
            }
            error={errors.vatRate?.message}
            {...register('vatRate')}
          />
        )}
      </FormSection>

      <FormSection title={t('invoicing.payment.title')}>
        <Controller
          control={control}
          name="acceptedPaymentMethods"
          render={({ field }) => (
            <fieldset className="flex flex-col gap-1 md:col-span-2" aria-describedby={methodsHintId}>
              <legend className="text-sm font-semibold text-text">{t('invoicing.payment.methods')}</legend>
              <p id={methodsHintId} className="text-sm text-text-secondary">
                {t('invoicing.payment.methodsHint')}
              </p>
              <div className="grid grid-cols-1 gap-x-6 xl:grid-cols-4 sm:grid-cols-2">
                {PAYMENT_METHODS.map((method) => (
                  <Checkbox
                    key={method}
                    label={tc(`paymentMethods.${method}`)}
                    name={field.name}
                    value={method}
                    checked={field.value.includes(method)}
                    onBlur={field.onBlur}
                    onChange={(event) => {
                      field.onChange(
                        event.target.checked
                          ? [...field.value, method]
                          : field.value.filter((value) => value !== method),
                      );
                    }}
                  />
                ))}
              </div>
              {errors.acceptedPaymentMethods?.message && (
                <p role="alert" className="text-sm text-danger-fg">
                  {errors.acceptedPaymentMethods.message}
                </p>
              )}
            </fieldset>
          )}
        />
        <TextareaField
          label={t('invoicing.mentions.bankDetails')}
          placeholder={t('invoicing.mentions.bankDetailsPlaceholder')}
          rows={2}
          error={errors.bankDetails?.message}
          {...register('bankDetails')}
        />
        <TextareaField
          label={t('invoicing.mentions.mobileMoney')}
          placeholder={t('invoicing.mentions.mobileMoneyPlaceholder')}
          rows={2}
          error={errors.mobileMoneyDetails?.message}
          {...register('mobileMoneyDetails')}
        />
      </FormSection>

      <FormSection title={t('invoicing.mentions.title')}>
        <TextareaField
          label={t('invoicing.mentions.invoiceFooter')}
          placeholder={t('invoicing.mentions.invoiceFooterPlaceholder')}
          rows={2}
          error={errors.invoiceFooter?.message}
          {...register('invoiceFooter')}
        />
        <TextareaField
          label={t('invoicing.mentions.terms')}
          placeholder={t('invoicing.mentions.termsPlaceholder')}
          rows={2}
          error={errors.termsAndConditions?.message}
          {...register('termsAndConditions')}
        />
      </FormSection>

      <FormActions
        dirty={isDirty}
        submitting={isSubmitting}
        onReset={() => {
          setFormError(null);
          reset();
        }}
      />
    </form>
  );
}
