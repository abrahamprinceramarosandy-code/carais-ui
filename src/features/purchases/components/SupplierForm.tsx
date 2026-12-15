import { zodResolver } from '@hookform/resolvers/zod';
import { type ReactNode, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { applyFieldErrors } from '@/shared/api/form-errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { usePaymentTerms } from '@/shared/reference/queries';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { FormSection } from '@/shared/ui/FormSection';
import { FormSkeleton } from '@/shared/ui/FormSkeleton';
import { SelectField } from '@/shared/ui/SelectField';
import { TextareaField } from '@/shared/ui/TextareaField';
import { TextField } from '@/shared/ui/TextField';
import {
  createSupplierSchema,
  SUPPLIER_FORM_FIELDS,
  type SupplierFormValues,
} from '../schemas/supplier-schema';

interface SupplierFormProps {
  mode: 'create' | 'edit';
  defaultValues: SupplierFormValues;
  /** Lève une ApiError en cas d'échec (les 422 sont reportées sur les champs). */
  onSubmit: (values: SupplierFormValues) => Promise<void>;
  cancelHref: string;
  submitting: boolean;
  /** Bloc affiché au-dessus des boutons (avertissement de doublon). */
  notice?: ReactNode;
}

/** Les conditions de paiement doivent être chargées avant le premier rendu (sinon la valeur enregistrée est perdue). */
export function SupplierForm(props: SupplierFormProps) {
  const paymentTerms = usePaymentTerms();
  if (paymentTerms.isPending) return <FormSkeleton />;
  return <SupplierFormFields {...props} />;
}

function SupplierFormFields({
  mode,
  defaultValues,
  onSubmit,
  cancelHref,
  submitting,
  notice,
}: SupplierFormProps) {
  const { t } = useTranslation('purchases');
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const paymentTerms = usePaymentTerms();
  const [formError, setFormError] = useState<string | null>(null);
  const schema = useMemo(() => createSupplierSchema(t), [t]);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SupplierFormValues>({ resolver: zodResolver(schema), defaultValues });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await onSubmit(values);
    } catch (error) {
      setFormError(applyFieldErrors(error, setError, SUPPLIER_FORM_FIELDS) ? null : getErrorMessage(error));
    }
  });

  // Conditions actives, plus celle déjà enregistrée si elle a été désactivée depuis
  const termOptions = (paymentTerms.data ?? [])
    .filter((term) => term.isActive || term.id === defaultValues.paymentTermId)
    .map((term) => ({ value: term.id, label: term.label }));

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-5">
      {formError && <Alert tone="danger">{formError}</Alert>}

      <FormSection title={t('suppliers.form.sections.identity')}>
        <TextField
          label={t('suppliers.form.name')}
          className="md:col-span-2"
          autoComplete="off"
          error={errors.name?.message}
          {...register('name')}
        />
        <TextField
          label={t('suppliers.form.nif')}
          autoComplete="off"
          error={errors.nif?.message}
          {...register('nif')}
        />
        <TextField
          label={t('suppliers.form.stat')}
          autoComplete="off"
          error={errors.stat?.message}
          {...register('stat')}
        />
      </FormSection>

      <FormSection title={t('suppliers.form.sections.contact')}>
        <TextField
          label={t('suppliers.form.phone')}
          type="tel"
          inputMode="tel"
          placeholder={t('suppliers.form.phonePlaceholder')}
          autoComplete="off"
          error={errors.phone?.message}
          {...register('phone')}
        />
        <TextField
          label={t('suppliers.form.email')}
          type="email"
          inputMode="email"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          error={errors.email?.message}
          {...register('email')}
        />
        <TextField
          label={t('suppliers.form.address')}
          error={errors.address?.message}
          {...register('address')}
        />
        <TextField label={t('suppliers.form.city')} error={errors.city?.message} {...register('city')} />
      </FormSection>

      <FormSection title={t('suppliers.form.sections.terms')}>
        <SelectField
          label={t('suppliers.form.paymentTerm')}
          placeholder={t('suppliers.form.paymentTermNone')}
          options={termOptions}
          error={errors.paymentTermId?.message}
          {...register('paymentTermId')}
        />
        <TextareaField
          label={t('suppliers.form.notes')}
          className="md:col-span-2"
          error={errors.notes?.message}
          {...register('notes')}
        />
      </FormSection>

      {notice}

      <div className="flex flex-col-reverse gap-2 md:flex-row md:justify-end">
        <ButtonLink to={cancelHref} variant="secondary">
          {t('suppliers.form.cancel')}
        </ButtonLink>
        <Button type="submit" loading={submitting || isSubmitting} disabled={!online || notice != null}>
          {mode === 'create' ? t('suppliers.form.submitCreate') : t('suppliers.form.submitEdit')}
        </Button>
      </div>
    </form>
  );
}
