import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useMemo } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ApiError } from '@/shared/api/errors';
import { applyFieldErrors } from '@/shared/api/form-errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { env } from '@/shared/config/env';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { PasswordField } from '@/shared/ui/PasswordField';
import { PasswordStrengthMeter } from '@/shared/ui/PasswordStrengthMeter';
import { TextField } from '@/shared/ui/TextField';
import { useForgotPassword, useResetPassword } from '../api/mutations';
import { useCooldown } from '../hooks/useCooldown';
import { createResetSchema, type ResetFormInput, type ResetValues } from '../schemas/auth-schemas';

const RESEND_COOLDOWN_SECONDS = 30;

interface ResetPasswordFormProps {
  identifier: string;
  challengeId: string;
  onChallengeChange: (challengeId: string) => void;
  onSuccess: () => void;
}

export function ResetPasswordForm({
  identifier,
  challengeId,
  onChallengeChange,
  onSuccess,
}: ResetPasswordFormProps) {
  const { t } = useTranslation('auth');
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const reset = useResetPassword();
  const resend = useForgotPassword();
  const cooldown = useCooldown(RESEND_COOLDOWN_SECONDS);
  const schema = useMemo(() => createResetSchema(t), [t]);
  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    resetField,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ResetFormInput, unknown, ResetValues>({
    resolver: zodResolver(schema),
    defaultValues: { code: '', password: '', confirmPassword: '' },
  });
  const password = useWatch({ control, name: 'password' });

  useEffect(() => {
    setFocus('code');
  }, [setFocus]);

  const onSubmit = handleSubmit(async ({ code, password: newPassword }) => {
    resend.reset();
    try {
      await reset.mutateAsync({ challengeId, code, newPassword });
      onSuccess();
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setError('code', { type: 'server', message: error.message || t('validation.codeFormat') });
        return;
      }
      if (error instanceof ApiError && error.fieldErrors.newPassword?.[0]) {
        setError('password', { type: 'server', message: error.fieldErrors.newPassword[0] });
        return;
      }
      applyFieldErrors(error, setError, ['code']);
    }
  });

  const onResend = () => {
    reset.reset();
    resend.mutate(
      { identifier, country: env.defaultCountry },
      {
        onSuccess: (response) => {
          onChallengeChange(response.challengeId);
          resetField('code');
          cooldown.restart();
        },
      },
    );
  };

  const resetError = reset.error instanceof ApiError && reset.error.status === 401 ? null : reset.error;

  return (
    <form onSubmit={(event) => void onSubmit(event)} noValidate className="flex flex-col gap-5">
      {resetError && <Alert tone="danger">{getErrorMessage(resetError)}</Alert>}
      {resend.error && <Alert tone="danger">{getErrorMessage(resend.error)}</Alert>}
      {resend.isSuccess && <Alert tone="success">{t('reset.resent')}</Alert>}
      <TextField
        label={t('reset.code')}
        inputMode="numeric"
        autoComplete="one-time-code"
        inputClassName="text-center text-xl font-semibold tracking-widest tabular-nums"
        error={errors.code?.message}
        {...register('code')}
      />
      <div className="flex flex-col gap-2">
        <PasswordField
          label={t('reset.newPassword')}
          autoComplete="new-password"
          hint={t('password.hint')}
          error={errors.password?.message}
          {...register('password')}
        />
        <PasswordStrengthMeter password={password} />
      </div>
      <PasswordField
        label={t('reset.confirmPassword')}
        autoComplete="new-password"
        error={errors.confirmPassword?.message}
        {...register('confirmPassword')}
      />
      <Button type="submit" fullWidth loading={isSubmitting} disabled={!online}>
        {t('reset.submit')}
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="self-center"
        onClick={onResend}
        loading={resend.isPending}
        disabled={cooldown.remaining > 0 || !online}
      >
        {cooldown.remaining > 0 ? t('otp.resendIn', { seconds: cooldown.remaining }) : t('reset.resend')}
      </Button>
    </form>
  );
}
