import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ApiError } from '@/shared/api/errors';
import { applyFieldErrors } from '@/shared/api/form-errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { Checkbox } from '@/shared/ui/Checkbox';
import { TextField } from '@/shared/ui/TextField';
import { useResendOtp, useVerifyOtp } from '../api/mutations';
import type { OtpChallenge } from '../api/types';
import { useCooldown } from '../hooks/useCooldown';
import { createOtpSchema, type OtpFormInput, type OtpValues } from '../schemas/auth-schemas';

const RESEND_COOLDOWN_SECONDS = 30;

interface OtpFormProps {
  challenge: OtpChallenge;
  onChallengeChange: (challenge: OtpChallenge) => void;
  onBack: () => void;
}

export function OtpForm({ challenge, onChallengeChange, onBack }: OtpFormProps) {
  const { t } = useTranslation('auth');
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const verify = useVerifyOtp();
  const resend = useResendOtp();
  const cooldown = useCooldown(RESEND_COOLDOWN_SECONDS);
  const schema = useMemo(() => createOtpSchema(t), [t]);
  const {
    register,
    handleSubmit,
    setError,
    resetField,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<OtpFormInput, unknown, OtpValues>({
    resolver: zodResolver(schema),
    defaultValues: { code: '', rememberDevice: true },
  });

  // L'étape remplace le formulaire de connexion : on place le curseur dans le champ code
  useEffect(() => {
    setFocus('code');
  }, [setFocus]);

  const onSubmit = handleSubmit(async ({ code, rememberDevice }) => {
    resend.reset();
    try {
      await verify.mutateAsync({ challengeId: challenge.challengeId, code, rememberDevice });
    } catch (error) {
      // 401 : code incorrect ou expiré, l'erreur va sur le champ
      if (error instanceof ApiError && error.status === 401) {
        setError('code', { type: 'server', message: error.message || t('validation.codeFormat') });
      } else {
        applyFieldErrors(error, setError, ['code']);
      }
    }
  });

  const onResend = () => {
    verify.reset();
    resend.mutate(challenge.challengeId, {
      onSuccess: (next) => {
        onChallengeChange(next);
        resetField('code');
        cooldown.restart();
      },
    });
  };

  const verifyError = verify.error instanceof ApiError && verify.error.status === 401 ? null : verify.error;

  return (
    <form onSubmit={(event) => void onSubmit(event)} noValidate className="flex flex-col gap-5">
      {verifyError && <Alert tone="danger">{getErrorMessage(verifyError)}</Alert>}
      {resend.error && <Alert tone="danger">{getErrorMessage(resend.error)}</Alert>}
      {resend.isSuccess && <Alert tone="success">{t('otp.resent')}</Alert>}
      <TextField
        label={t('otp.code')}
        inputMode="numeric"
        autoComplete="one-time-code"
        inputClassName="text-center text-xl font-semibold tracking-widest tabular-nums"
        error={errors.code?.message}
        {...register('code')}
      />
      <Checkbox label={t('otp.rememberDevice')} {...register('rememberDevice')} />
      <Button type="submit" fullWidth loading={isSubmitting} disabled={!online}>
        {t('otp.submit')}
      </Button>
      <div className="flex flex-col items-center gap-1">
        <Button
          variant="ghost"
          size="sm"
          onClick={onResend}
          loading={resend.isPending}
          disabled={cooldown.remaining > 0 || !online}
        >
          {cooldown.remaining > 0 ? t('otp.resendIn', { seconds: cooldown.remaining }) : t('otp.resend')}
        </Button>
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft aria-hidden className="size-4" strokeWidth={2} />
          {t('otp.changeAccount')}
        </Button>
      </div>
    </form>
  );
}
