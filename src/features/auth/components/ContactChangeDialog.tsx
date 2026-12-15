import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ApiError } from '@/shared/api/errors';
import { applyFieldErrors } from '@/shared/api/form-errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { env } from '@/shared/config/env';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';
import { PasswordField } from '@/shared/ui/PasswordField';
import { TextField } from '@/shared/ui/TextField';
import { notify } from '@/shared/ui/toast';
import { useRequestContactChange, useResendContactChange, useVerifyContactChange } from '../api/mutations';
import type { OtpChallenge } from '../api/types';
import { useCooldown } from '../hooks/useCooldown';
import {
  type CodeFormInput,
  type CodeValues,
  type ContactChangeValues,
  type ContactField,
  createCodeSchema,
  createContactChangeSchema,
} from '../schemas/auth-schemas';

const RESEND_COOLDOWN_SECONDS = 30;

/** Étape 1 : nouvelle valeur + mot de passe actuel (l'API le vérifie avant d'envoyer le code). */
function RequestStep({
  field,
  onCodeSent,
  onCancel,
}: {
  field: ContactField;
  onCodeSent: (challenge: OtpChallenge) => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation('auth');
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const request = useRequestContactChange();
  const [formError, setFormError] = useState<string | null>(null);
  const schema = useMemo(() => createContactChangeSchema(t, field), [t, field]);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ContactChangeValues>({
    resolver: zodResolver(schema),
    defaultValues: { value: '', currentPassword: '' },
  });

  const submit = handleSubmit(async ({ value, currentPassword }) => {
    setFormError(null);
    try {
      const challenge = await request.mutateAsync({
        field,
        value,
        currentPassword,
        ...(field === 'phone' ? { country: env.defaultCountry } : {}),
      });
      onCodeSent(challenge);
    } catch (error) {
      setFormError(
        applyFieldErrors(error, setError, ['value', 'currentPassword']) ? null : getErrorMessage(error),
      );
    }
  });

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-5">
      {formError && <Alert tone="danger">{formError}</Alert>}
      {field === 'phone' ? (
        <TextField
          label={t('profile.identifiers.newPhone')}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder={t('profile.identifiers.phonePlaceholder')}
          error={errors.value?.message}
          {...register('value')}
        />
      ) : (
        <TextField
          label={t('profile.identifiers.newEmail')}
          type="email"
          inputMode="email"
          autoCapitalize="none"
          autoComplete="email"
          spellCheck={false}
          error={errors.value?.message}
          {...register('value')}
        />
      )}
      <PasswordField
        label={t('profile.password.current')}
        autoComplete="current-password"
        hint={t('profile.identifiers.passwordHint')}
        error={errors.currentPassword?.message}
        {...register('currentPassword')}
      />
      <div className="flex flex-col-reverse gap-2 md:flex-row md:justify-end">
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          {t('profile.identifiers.cancel')}
        </Button>
        <Button type="submit" loading={isSubmitting} disabled={!online}>
          {t('profile.identifiers.sendCode')}
        </Button>
      </div>
    </form>
  );
}

/** Étape 2 : code reçu sur la nouvelle valeur ; l'identifiant n'est remplacé qu'ici. */
function VerifyStep({
  field,
  challenge,
  onChallengeChange,
  onBack,
  onDone,
}: {
  field: ContactField;
  challenge: OtpChallenge;
  onChallengeChange: (challenge: OtpChallenge) => void;
  onBack: () => void;
  onDone: () => void;
}) {
  const { t } = useTranslation('auth');
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const verify = useVerifyContactChange();
  const resend = useResendContactChange();
  const cooldown = useCooldown(RESEND_COOLDOWN_SECONDS);
  const [formError, setFormError] = useState<string | null>(null);
  const schema = useMemo(() => createCodeSchema(t), [t]);
  const {
    register,
    handleSubmit,
    setError,
    resetField,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<CodeFormInput, unknown, CodeValues>({
    resolver: zodResolver(schema),
    defaultValues: { code: '' },
  });

  useEffect(() => {
    setFocus('code');
  }, [setFocus]);

  const submit = handleSubmit(async ({ code }) => {
    setFormError(null);
    resend.reset();
    try {
      await verify.mutateAsync({ challengeId: challenge.challengeId, code });
      notify.success(
        field === 'phone' ? t('profile.identifiers.phoneChanged') : t('profile.identifiers.emailChanged'),
      );
      onDone();
    } catch (error) {
      // 401 : code incorrect ou expiré, l'erreur va sur le champ
      if (error instanceof ApiError && error.status === 401) {
        setError('code', { type: 'server', message: error.message || t('validation.codeFormat') });
      } else {
        setFormError(applyFieldErrors(error, setError, ['code']) ? null : getErrorMessage(error));
      }
    }
  });

  const onResend = () => {
    setFormError(null);
    resend.mutate(challenge.challengeId, {
      onSuccess: (next) => {
        onChallengeChange(next);
        resetField('code');
        cooldown.restart();
      },
    });
  };

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-5">
      <p className="text-sm text-text-secondary">
        {challenge.channel === 'sms'
          ? t('otp.subtitle_sms', { destination: challenge.destination })
          : t('otp.subtitle_email', { destination: challenge.destination })}
      </p>
      {formError && <Alert tone="danger">{formError}</Alert>}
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
      <Button type="submit" fullWidth loading={isSubmitting} disabled={!online}>
        {t('profile.identifiers.confirm')}
      </Button>
      <div className="flex flex-col items-center gap-1">
        <Button
          variant="ghost"
          size="sm"
          onClick={onResend}
          loading={resend.isPending}
          disabled={cooldown.remaining > 0 || !online || isSubmitting}
        >
          {cooldown.remaining > 0 ? t('otp.resendIn', { seconds: cooldown.remaining }) : t('otp.resend')}
        </Button>
        <Button variant="ghost" size="sm" onClick={onBack} disabled={isSubmitting}>
          <ArrowLeft aria-hidden className="size-4" strokeWidth={2} />
          {field === 'phone' ? t('profile.identifiers.backPhone') : t('profile.identifiers.backEmail')}
        </Button>
      </div>
    </form>
  );
}

function ContactChangeFlow({ field, onDone }: { field: ContactField; onDone: () => void }) {
  const [challenge, setChallenge] = useState<OtpChallenge | null>(null);
  return challenge ? (
    <VerifyStep
      field={field}
      challenge={challenge}
      onChallengeChange={setChallenge}
      onBack={() => {
        setChallenge(null);
      }}
      onDone={onDone}
    />
  ) : (
    <RequestStep field={field} onCodeSent={setChallenge} onCancel={onDone} />
  );
}

/** Changer le téléphone ou l'e-mail de connexion, avec vérification par code. */
export function ContactChangeDialog({
  field,
  hasValue,
  onClose,
}: {
  /** null = fenêtre fermée. */
  field: ContactField | null;
  hasValue: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation('auth');
  let title = '';
  if (field === 'phone')
    title = hasValue ? t('profile.identifiers.changePhone') : t('profile.identifiers.addPhone');
  if (field === 'email')
    title = hasValue ? t('profile.identifiers.changeEmail') : t('profile.identifiers.addEmail');

  return (
    <Modal
      open={field !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={title}
      description={
        field === 'email' ? t('profile.identifiers.dialogEmail') : t('profile.identifiers.dialogPhone')
      }
    >
      {field && <ContactChangeFlow key={field} field={field} onDone={onClose} />}
    </Modal>
  );
}
