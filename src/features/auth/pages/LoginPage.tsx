import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { env } from '@/shared/config/env';
import { PageTitle } from '@/shared/ui/PageTitle';
import type { OtpChallenge } from '../api/types';
import { AuthHeader } from '../components/AuthHeader';
import { LoginForm } from '../components/LoginForm';
import { LoginReasonAlert } from '../components/LoginReasonAlert';
import { OtpForm } from '../components/OtpForm';

const NBSP = String.fromCharCode(0xa0);

/**
 * Connexion en deux étapes sur la même page : identifiants, puis code OTP si l'appareil
 * est inconnu. Le challengeId reste en mémoire (jamais dans l'URL ni le stockage).
 */
export default function LoginPage() {
  const { t } = useTranslation('auth');
  const [challenge, setChallenge] = useState<OtpChallenge | null>(null);

  if (challenge) {
    const { channel } = challenge;
    // Numéro masqué (« +261 ••• •• 910 ») : jamais coupé en fin de ligne
    const destination = challenge.destination.replace(/ /g, NBSP);
    return (
      <>
        <PageTitle title={t('otp.title')} />
        <AuthHeader
          title={t('otp.title')}
          subtitle={
            channel === 'email'
              ? t('otp.subtitle_email', { destination })
              : t('otp.subtitle_sms', { destination })
          }
        />
        <OtpForm
          challenge={challenge}
          onChallengeChange={setChallenge}
          onBack={() => {
            setChallenge(null);
          }}
        />
      </>
    );
  }

  return (
    <>
      <PageTitle title={t('login.title')} />
      <AuthHeader title={t('login.title')} subtitle={t('login.subtitle')} />
      <LoginReasonAlert />
      <LoginForm onOtpRequired={setChallenge} />
      {env.supportContact && (
        <p className="mt-8 text-center text-sm text-text-secondary">
          {t('login.noAccount', { contact: env.supportContact })}
        </p>
      )}
    </>
  );
}
