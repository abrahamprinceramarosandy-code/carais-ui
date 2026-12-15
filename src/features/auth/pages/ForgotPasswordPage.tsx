import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Alert } from '@/shared/ui/Alert';
import { PageTitle } from '@/shared/ui/PageTitle';
import { TextLink } from '@/shared/ui/TextLink';
import { AuthHeader } from '../components/AuthHeader';
import { ForgotRequestForm } from '../components/ForgotRequestForm';
import { ResetPasswordForm } from '../components/ResetPasswordForm';

interface ResetStep {
  identifier: string;
  challengeId: string;
  /** Message neutre de l'API : ne révèle pas si le compte existe. */
  message: string;
}

/** Mot de passe oublié en deux étapes : identifiant, puis code reçu + nouveau mot de passe. */
export default function ForgotPasswordPage() {
  const { t } = useTranslation('auth');
  const navigate = useNavigate();
  const [step, setStep] = useState<ResetStep | null>(null);

  return (
    <>
      <PageTitle title={step ? t('reset.title') : t('forgot.title')} />
      {step ? (
        <>
          <AuthHeader title={t('reset.title')} />
          <Alert tone="info" className="mb-5">
            {step.message}
          </Alert>
          <ResetPasswordForm
            identifier={step.identifier}
            challengeId={step.challengeId}
            onChallengeChange={(challengeId) => {
              setStep({ ...step, challengeId });
            }}
            onSuccess={() => {
              void navigate('/connexion?motif=mot-de-passe-modifie', { replace: true });
            }}
          />
        </>
      ) : (
        <>
          <AuthHeader title={t('forgot.title')} subtitle={t('forgot.subtitle')} />
          <ForgotRequestForm
            onCodeSent={(identifier, { challengeId, message }) => {
              setStep({ identifier, challengeId, message });
            }}
          />
        </>
      )}
      <div className="mt-6 flex justify-center">
        <TextLink to="/connexion" className="inline-flex min-h-11 items-center gap-1.5 text-sm">
          <ArrowLeft aria-hidden className="size-4" strokeWidth={2} />
          {t('forgot.backToLogin')}
        </TextLink>
      </div>
    </>
  );
}
