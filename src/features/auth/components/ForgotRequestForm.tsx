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
import { TextField } from '@/shared/ui/TextField';
import { useForgotPassword } from '../api/mutations';
import type { ForgotPasswordResponse } from '../api/types';
import { createForgotSchema, type ForgotValues } from '../schemas/auth-schemas';

interface ForgotRequestFormProps {
  onCodeSent: (identifier: string, response: ForgotPasswordResponse) => void;
}

export function ForgotRequestForm({ onCodeSent }: ForgotRequestFormProps) {
  const { t } = useTranslation('auth');
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const forgot = useForgotPassword();
  const schema = useMemo(() => createForgotSchema(t), [t]);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({ resolver: zodResolver(schema), defaultValues: { identifier: '' } });

  const [formError, setFormError] = useState<string | null>(null);

  const onSubmit = handleSubmit(async ({ identifier }) => {
    setFormError(null);
    try {
      const response = await forgot.mutateAsync({ identifier, country: env.defaultCountry });
      onCodeSent(identifier, response);
    } catch (error) {
      setFormError(applyFieldErrors(error, setError, ['identifier']) ? null : getErrorMessage(error));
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
      <Button type="submit" fullWidth loading={isSubmitting} disabled={!online}>
        {t('forgot.submit')}
      </Button>
    </form>
  );
}
