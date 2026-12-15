import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ApiError } from '@/shared/api/errors';
import { applyFieldErrors } from '@/shared/api/form-errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { PasswordField } from '@/shared/ui/PasswordField';
import { PasswordStrengthMeter } from '@/shared/ui/PasswordStrengthMeter';
import { notify } from '@/shared/ui/toast';
import { useChangePassword } from '../api/mutations';
import { type ChangePasswordValues, createChangePasswordSchema } from '../schemas/auth-schemas';

const EMPTY: ChangePasswordValues = { currentPassword: '', password: '', confirmPassword: '' };

export function ChangePasswordForm() {
  const { t } = useTranslation('auth');
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const change = useChangePassword();
  const schema = useMemo(() => createChangePasswordSchema(t), [t]);
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordValues>({ resolver: zodResolver(schema), defaultValues: EMPTY });
  const password = useWatch({ control, name: 'password' });

  const submit = handleSubmit(async ({ currentPassword, password: newPassword }) => {
    try {
      await change.mutateAsync({ currentPassword, newPassword });
      reset(EMPTY);
      notify.success(t('profile.password.changed'));
    } catch (error) {
      applyFieldErrors(error, setError, ['currentPassword']);
      // L'API nomme le champ newPassword ; le formulaire, password
      const newPasswordError = error instanceof ApiError ? error.fieldErrors.newPassword?.[0] : undefined;
      if (newPasswordError) setError('password', { type: 'server', message: newPasswordError });
    }
  });

  // Les erreurs reportées sur un champ ne sont pas répétées au-dessus du formulaire
  const showGlobalError =
    change.error instanceof ApiError
      ? Object.keys(change.error.fieldErrors).length === 0
      : change.error !== null;

  return (
    <Card className="p-4 md:p-6">
      <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-5">
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-semibold text-text">{t('profile.password.title')}</h2>
          <p className="text-sm text-text-secondary">{t('profile.password.description')}</p>
        </div>
        {showGlobalError && <Alert tone="danger">{getErrorMessage(change.error)}</Alert>}
        <div className="grid gap-5 md:grid-cols-2">
          <PasswordField
            label={t('profile.password.current')}
            autoComplete="current-password"
            error={errors.currentPassword?.message}
            {...register('currentPassword')}
          />
          {/* Mot de passe actuel seul sur sa ligne, puis le nouveau et sa confirmation côte à côte */}
          <div className="flex flex-col gap-2 md:col-start-1">
            <PasswordField
              label={t('profile.password.new')}
              autoComplete="new-password"
              hint={t('password.hint')}
              error={errors.password?.message}
              {...register('password')}
            />
            <PasswordStrengthMeter password={password} />
          </div>
          <PasswordField
            label={t('profile.password.confirm')}
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />
        </div>
        <div className="flex md:justify-end">
          <Button
            type="submit"
            variant="secondary"
            fullWidth
            className="md:w-auto"
            loading={isSubmitting}
            disabled={!online}
          >
            {t('profile.password.submit')}
          </Button>
        </div>
      </form>
    </Card>
  );
}
