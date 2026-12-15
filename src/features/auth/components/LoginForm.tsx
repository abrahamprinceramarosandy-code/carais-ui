import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { applyFieldErrors } from '@/shared/api/form-errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { env } from '@/shared/config/env';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { Checkbox } from '@/shared/ui/Checkbox';
import { PasswordField } from '@/shared/ui/PasswordField';
import { TextField } from '@/shared/ui/TextField';
import { TextLink } from '@/shared/ui/TextLink';
import { useLogin } from '../api/mutations';
import type { OtpChallenge } from '../api/types';
import { createLoginSchema, type LoginValues } from '../schemas/auth-schemas';

export function LoginForm({ onOtpRequired }: { onOtpRequired: (challenge: OtpChallenge) => void }) {
  const { t } = useTranslation('auth');
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const login = useLogin();
  const schema = useMemo(() => createLoginSchema(t), [t]);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(schema),
    defaultValues: { identifier: '', password: '', rememberMe: false },
  });

  const [formError, setFormError] = useState<string | null>(null);

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const response = await login.mutateAsync({ ...values, country: env.defaultCountry });
      const { status, challengeId, channel, destination } = response;
      if (status === 'otp_required' && challengeId && channel && destination) {
        onOtpRequired({ challengeId, channel, destination });
      }
    } catch (error) {
      setFormError(
        applyFieldErrors(error, setError, ['identifier', 'password']) ? null : getErrorMessage(error),
      );
    }
  });

  return (
    <form onSubmit={(event) => void onSubmit(event)} noValidate className="flex flex-col gap-5">
      {formError && <Alert tone="danger">{formError}</Alert>}
      <TextField
        label={t('login.identifier')}
        placeholder={t('login.identifierPlaceholder')}
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        error={errors.identifier?.message}
        {...register('identifier')}
      />
      <PasswordField
        label={t('login.password')}
        labelAside={
          <TextLink to="/mot-de-passe-oublie" className="-my-3 inline-flex min-h-11 items-center text-sm">
            {t('login.forgot')}
          </TextLink>
        }
        autoComplete="current-password"
        error={errors.password?.message}
        {...register('password')}
      />
      <Checkbox label={t('login.rememberMe')} {...register('rememberMe')} />
      <Button type="submit" fullWidth loading={isSubmitting} disabled={!online}>
        {t('login.submit')}
      </Button>
    </form>
  );
}
