import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { applyFieldErrors } from '@/shared/api/form-errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import type { AuthUser } from '@/shared/auth/types';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { FormSection } from '@/shared/ui/FormSection';
import { TextField } from '@/shared/ui/TextField';
import { notify } from '@/shared/ui/toast';
import { useUpdateProfile } from '../api/mutations';
import { createProfileSchema, type ProfileValues } from '../schemas/auth-schemas';

const toFormValues = (user: AuthUser): ProfileValues => ({ fullName: user.fullName });

function ReadOnlyItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-sm font-semibold text-text">{label}</dt>
      <dd className="text-md text-text-secondary tabular-nums">{value}</dd>
    </div>
  );
}

/**
 * Nom (PATCH /auth/me). Le délai de déconnexion automatique est fixé à 30 minutes (cahier §5.2) :
 * il n'est pas proposé au choix, même si l'API le permet.
 */
export function ProfileForm({ user }: { user: AuthUser }) {
  const { t } = useTranslation('auth');
  const { t: tc } = useTranslation();
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const update = useUpdateProfile();
  const [formError, setFormError] = useState<string | null>(null);
  const schema = useMemo(() => createProfileSchema(t), [t]);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileValues>({ resolver: zodResolver(schema), defaultValues: toFormValues(user) });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const saved = await update.mutateAsync({ fullName: values.fullName });
      reset(toFormValues(saved));
      notify.success(t('profile.account.saved'));
    } catch (error) {
      setFormError(applyFieldErrors(error, setError, ['fullName']) ? null : getErrorMessage(error));
    }
  });

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-5">
      <FormSection title={t('profile.account.title')}>
        {formError && (
          <Alert tone="danger" className="md:col-span-2">
            {formError}
          </Alert>
        )}
        <TextField
          label={t('profile.account.fullName')}
          autoComplete="name"
          error={errors.fullName?.message}
          {...register('fullName')}
        />
        <p className="self-end text-sm text-text-secondary">{t('profile.account.idleHint')}</p>
        <dl className="grid gap-5 border-t border-border-subtle pt-5 md:col-span-2 md:grid-cols-2">
          <ReadOnlyItem label={t('profile.account.role')} value={tc(`roles.${user.role}`)} />
          <ReadOnlyItem label={t('profile.account.company')} value={user.company.name} />
        </dl>
      </FormSection>
      <div className="flex flex-col-reverse gap-2 md:flex-row md:justify-end">
        <Button
          variant="secondary"
          onClick={() => {
            setFormError(null);
            reset();
          }}
          disabled={!isDirty || isSubmitting}
        >
          {t('profile.account.reset')}
        </Button>
        <Button type="submit" loading={isSubmitting} disabled={!online || !isDirty}>
          {t('profile.account.submit')}
        </Button>
      </div>
    </form>
  );
}
