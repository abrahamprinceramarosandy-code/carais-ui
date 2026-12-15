import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { Alert, type AlertTone } from '@/shared/ui/Alert';

type Reason = 'idle' | 'expired' | 'passwordReset' | 'invitationAccepted' | 'loggedOutEverywhere';

/** Message affiché selon le paramètre ?motif= de l'URL. */
const REASONS: Record<string, { key: Reason; tone: AlertTone }> = {
  inactivite: { key: 'idle', tone: 'info' },
  expiree: { key: 'expired', tone: 'info' },
  'mot-de-passe-modifie': { key: 'passwordReset', tone: 'success' },
  'compte-active': { key: 'invitationAccepted', tone: 'success' },
  'tous-les-appareils': { key: 'loggedOutEverywhere', tone: 'success' },
};

export function LoginReasonAlert() {
  const { t } = useTranslation('auth');
  const [params] = useSearchParams();
  const reason = REASONS[params.get('motif') ?? ''];
  if (!reason) return null;
  return (
    <Alert tone={reason.tone} className="mb-5">
      {t(`login.reasons.${reason.key}`)}
    </Alert>
  );
}
