import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ApiError } from '@/shared/api/errors';
import { applyFieldErrors } from '@/shared/api/form-errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { PasswordField } from '@/shared/ui/PasswordField';
import { PasswordStrengthMeter } from '@/shared/ui/PasswordStrengthMeter';
import { useAcceptInvitation } from '../api/mutations';
import { createNewPasswordSchema, type NewPasswordValues } from '../schemas/auth-schemas';

interface InvitationFormProps {
  token: string;
  onAccepted: () => void;
  onExpired: () => void;
}

export function InvitationForm({ token, onAccepted, onExpired }: InvitationFormProps) {
  const { t } = useTranslation('auth');
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const accept = useAcceptInvitation();
  const schema = useMemo(() => createNewPasswordSchema(t), [t]);
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<NewPasswordValues>({
    resolver: zodResolver(schema),
    defaultValues: { password: '', confirmPassword: '' },
  });
  const password = useWatch({ control, name: 'password' });

  const [formError, setFormError] = useState<string | null>(null);

  const onSubmit = handleSubmit(async ({ password: newPassword }) => {
    setFormError(null);
    try {
      await accept.mutateAsync({ token, password: newPassword });
      onAccepted();
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        onExpired();
        return;
      }
      setFormError(applyFieldErrors(error, setError, ['password']) ? null : getErrorMessage(error));
    }
  });

  return (
    <form onSubmit={(event) => void onSubmit(event)} noValidate className="flex flex-col gap-5">
      {formError && <Alert tone="danger">{formError}</Alert>}
      <div className="flex flex-col gap-2">
        <PasswordField
          label={t('invitation.password')}
          autoComplete="new-password"
          hint={t('password.hint')}
          error={errors.password?.message}
          {...register('password')}
        />
        <PasswordStrengthMeter password={password} />
      </div>
      <PasswordField
        label={t('invitation.confirmPassword')}
        autoComplete="new-password"
        error={errors.confirmPassword?.message}
        {...register('confirmPassword')}
      />
      <Button type="submit" fullWidth loading={isSubmitting} disabled={!online}>
        {t('invitation.submit')}
      </Button>
    </form>
  );
}
