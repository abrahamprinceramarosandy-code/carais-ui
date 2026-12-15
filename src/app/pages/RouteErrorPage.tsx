import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { Button } from '@/shared/ui/Button';
import { ErrorState } from '@/shared/ui/ErrorState';

/**
 * Souvent un fichier JS introuvable : nouvelle version déployée (onglet resté ouvert) ou page jamais ouverte
 * hors connexion. Ne dépend pas de la session.
 */
export function RouteErrorPage() {
  const { t } = useTranslation();
  const online = useOnlineStatus();
  const [wasOffline, setWasOffline] = useState(false);
  if (!online && !wasOffline) setWasOffline(true);

  // Page manquée hors connexion : rechargée d'elle-même au retour du réseau
  useEffect(() => {
    if (online && wasOffline) window.location.reload();
  }, [online, wasOffline]);

  return (
    <div className="flex flex-1 items-center justify-center bg-canvas px-4 py-10">
      <ErrorState
        title={online ? t('routeError.title') : t('routeError.offlineTitle')}
        message={online ? t('routeError.description') : t('routeError.offlineDescription')}
        action={
          <Button
            variant="secondary"
            disabled={!online}
            onClick={() => {
              window.location.reload();
            }}
          >
            {t('actions.reload')}
          </Button>
        }
      />
    </div>
  );
}
