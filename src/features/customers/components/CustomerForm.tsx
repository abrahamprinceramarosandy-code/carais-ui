import { zodResolver } from '@hookform/resolvers/zod';
import { type ReactNode, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { applyFieldErrors } from '@/shared/api/form-errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useMoney } from '@/shared/hooks/useMoney';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { usePaymentTerms, useSalesReps } from '@/shared/reference/queries';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { FormSection } from '@/shared/ui/FormSection';
import { FormSkeleton } from '@/shared/ui/FormSkeleton';
import { MoneyInput } from '@/shared/ui/MoneyInput';
import { SelectField } from '@/shared/ui/SelectField';
import { TextareaField } from '@/shared/ui/TextareaField';
import { TextField } from '@/shared/ui/TextField';
import {
  CUSTOMER_FORM_FIELDS,
  type CustomerFormValues,
  createCustomerSchema,
} from '../schemas/customer-schema';
import { CustomerTypeField } from './CustomerTypeField';

interface CustomerFormProps {
  mode: 'create' | 'edit';
  defaultValues: CustomerFormValues;
  /** Lève une ApiError en cas d'échec (les 422 sont reportées sur les champs). */
  onSubmit: (values: CustomerFormValues) => Promise<void>;
  cancelHref: string;
  submitting: boolean;
  /** Bloc affiché au-dessus des boutons (avertissement de doublon). */
  notice?: ReactNode;
  /** Modification : nom du commercial responsable (affiché en lecture seule au commercial, même s'il est désactivé). */
  salesRepName?: string | null;
}

/**
 * Les listes déroulantes doivent avoir leurs options avant le premier rendu : sinon, en modification,
 * le commercial ou la condition enregistrés ne peuvent pas être sélectionnés et le champ paraît vide.
 */
export function CustomerForm(props: CustomerFormProps) {
  const salesReps = useSalesReps();
  const paymentTerms = usePaymentTerms();
  if (salesReps.isPending || paymentTerms.isPending) return <FormSkeleton />;
  return <CustomerFormFields {...props} />;
}

function CustomerFormFields({
  mode,
  defaultValues,
  onSubmit,
  cancelHref,
  submitting,
  notice,
  salesRepName,
}: CustomerFormProps) {
  const { t } = useTranslation('customers');
  const online = useOnlineStatus();
  const money = useMoney();
  const getErrorMessage = useErrorMessage();
  const user = useCurrentUser();
  const salesReps = useSalesReps();
  const paymentTerms = usePaymentTerms();
  const [formError, setFormError] = useState<string | null>(null);
  const schema = useMemo(() => createCustomerSchema(t), [t]);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CustomerFormValues>({ resolver: zodResolver(schema), defaultValues });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await onSubmit(values);
    } catch (error) {
      applyFieldErrors(error, setError, CUSTOMER_FORM_FIELDS);
      setFormError(getErrorMessage(error));
    }
  });

  const termOptions = (paymentTerms.data ?? [])
    .filter((term) => term.isActive)
    .map((term) => ({ value: term.id, label: term.label }));
  const repOptions = (salesReps.data ?? []).map((rep) => ({ value: rep.id, label: rep.fullName }));
  // Commercial connecté : il voit à qui le client est confié, sans pouvoir le changer (l'API le lui attribue à la
  // création). Le champ n'est pas envoyé (toUpdatePayload).
  const salesRepLocked = !can(user.role, 'customers.assignSalesRep');
  const lockedRepName = mode === 'create' ? user.fullName : (salesRepName ?? t('form.salesRepNone'));

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-5">
      {formError && <Alert tone="danger">{formError}</Alert>}

      <FormSection title={t('form.sections.identity')}>
        <div className="md:col-span-2">
          <Controller
            control={control}
            name="type"
            render={({ field }) => (
              <CustomerTypeField name={field.name} value={field.value} onChange={field.onChange} />
            )}
          />
        </div>
        <TextField
          label={t('form.name')}
          className="md:col-span-2"
          autoComplete="off"
          error={errors.name?.message}
          {...register('name')}
        />
        <TextField
          label={t('form.nif')}
          autoComplete="off"
          error={errors.nif?.message}
          {...register('nif')}
        />
        <TextField
          label={t('form.stat')}
          autoComplete="off"
          error={errors.stat?.message}
          {...register('stat')}
        />
      </FormSection>

      <FormSection title={t('form.sections.contact')}>
        <TextField
          label={t('form.phone')}
          type="tel"
          inputMode="tel"
          placeholder={t('form.phonePlaceholder')}
          autoComplete="off"
          error={errors.phone?.message}
          {...register('phone')}
        />
        <TextField
          label={t('form.email')}
          type="email"
          inputMode="email"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          error={errors.email?.message}
          {...register('email')}
        />
        <TextField label={t('form.address')} error={errors.address?.message} {...register('address')} />
        <TextField label={t('form.city')} error={errors.city?.message} {...register('city')} />
      </FormSection>

      <FormSection title={t('form.sections.commercial')}>
        {salesRepLocked ? (
          <TextField
            label={t('form.salesRep')}
            value={lockedRepName}
            readOnly
            hint={t('form.salesRepLocked')}
            error={errors.salesRepId?.message}
          />
        ) : (
          <SelectField
            label={t('form.salesRep')}
            // « Aucun » : client sans commercial (l'API n'attribue d'office que le commercial qui crée le client)
            placeholder={t('form.salesRepNone')}
            options={repOptions}
            error={errors.salesRepId?.message}
            {...register('salesRepId')}
          />
        )}
        <SelectField
          label={t('form.paymentTerm')}
          placeholder={t('form.paymentTermDefault')}
          options={termOptions}
          error={errors.paymentTermId?.message}
          {...register('paymentTermId')}
        />
        <Controller
          control={control}
          name="creditLimit"
          render={({ field }) => (
            <MoneyInput
              label={t('form.creditLimit')}
              hint={t('form.creditLimitHint')}
              name={field.name}
              ref={field.ref}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              decimals={money.decimals}
              suffix={money.suffix}
              error={errors.creditLimit?.message}
            />
          )}
        />
        <TextareaField
          label={t('form.notes')}
          className="md:col-span-2"
          error={errors.notes?.message}
          {...register('notes')}
        />
      </FormSection>

      {notice}

      <div className="flex flex-col-reverse gap-2 md:flex-row md:justify-end">
        <ButtonLink to={cancelHref} variant="secondary">
          {t('form.cancel')}
        </ButtonLink>
        <Button type="submit" loading={submitting || isSubmitting} disabled={!online || notice != null}>
          {mode === 'create' ? t('form.submitCreate') : t('form.submitEdit')}
        </Button>
      </div>
    </form>
  );
}
