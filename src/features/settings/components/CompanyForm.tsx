import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { applyFieldErrors } from '@/shared/api/form-errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { formatDate } from '@/shared/lib/format/date';
import { Alert } from '@/shared/ui/Alert';
import { FormSection } from '@/shared/ui/FormSection';
import { TextField } from '@/shared/ui/TextField';
import { notify } from '@/shared/ui/toast';
import { useUpdateCompany } from '../api/mutations';
import type { Company } from '../api/types';
import {
  COMPANY_FIELDS,
  type CompanyFormValues,
  companyToFormValues,
  createCompanySchema,
  toCompanyPayload,
} from '../schemas/company-schema';
import { CompanyLogoField } from './CompanyLogoField';
import { FormActions } from './FormActions';

export function CompanyForm({ company }: { company: Company }) {
  const { t } = useTranslation('settings');
  const getErrorMessage = useErrorMessage();
  const update = useUpdateCompany();
  const [formError, setFormError] = useState<string | null>(null);
  const schema = useMemo(() => createCompanySchema(t), [t]);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<CompanyFormValues>({
    resolver: zodResolver(schema),
    defaultValues: companyToFormValues(company),
  });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const saved = await update.mutateAsync(toCompanyPayload(values));
      reset(companyToFormValues(saved));
      notify.success(t('form.saved'));
    } catch (error) {
      // Une erreur placée sous son champ n'est pas répétée en haut du formulaire
      setFormError(applyFieldErrors(error, setError, COMPANY_FIELDS) ? null : getErrorMessage(error));
    }
  });

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-5">
      {formError && <Alert tone="danger">{formError}</Alert>}

      <FormSection title={t('company.sections.identity')}>
        <CompanyLogoField name={company.name} logoUrl={company.logoUrl} />
        {company.licenseExpiresAt && (
          <p className="text-sm text-text-secondary md:col-span-2">
            {t('company.license', { date: formatDate(company.licenseExpiresAt) })}
          </p>
        )}
        <TextField
          label={t('company.name')}
          autoComplete="organization"
          error={errors.name?.message}
          {...register('name')}
        />
        <TextField
          label={t('company.legalForm')}
          placeholder={t('company.legalFormPlaceholder')}
          autoComplete="off"
          error={errors.legalForm?.message}
          {...register('legalForm')}
        />
      </FormSection>

      <FormSection title={t('company.sections.legal')}>
        <TextField
          label={t('company.nif')}
          placeholder={t('company.nifPlaceholder')}
          autoComplete="off"
          error={errors.nif?.message}
          {...register('nif')}
        />
        <TextField
          label={t('company.stat')}
          placeholder={t('company.statPlaceholder')}
          autoComplete="off"
          error={errors.stat?.message}
          {...register('stat')}
        />
        <TextField
          label={t('company.rcs')}
          placeholder={t('company.rcsPlaceholder')}
          autoComplete="off"
          error={errors.rcs?.message}
          {...register('rcs')}
        />
        <TextField
          label={t('company.taxRegime')}
          placeholder={t('company.taxRegimePlaceholder')}
          autoComplete="off"
          error={errors.taxRegime?.message}
          {...register('taxRegime')}
        />
      </FormSection>

      <FormSection title={t('company.sections.contact')}>
        <TextField
          label={t('company.phone')}
          type="tel"
          inputMode="tel"
          placeholder={t('company.phonePlaceholder')}
          autoComplete="off"
          error={errors.phone?.message}
          {...register('phone')}
        />
        <TextField
          label={t('company.email')}
          type="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          autoComplete="off"
          error={errors.email?.message}
          {...register('email')}
        />
        <TextField
          label={t('company.address')}
          autoComplete="off"
          error={errors.address?.message}
          {...register('address')}
        />
        <TextField
          label={t('company.city')}
          autoComplete="off"
          error={errors.city?.message}
          {...register('city')}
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
