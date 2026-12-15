import { RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { env } from '@/shared/config/env';
import { Button } from '@/shared/ui/Button';

/** Une application restée ouverte toute la journée vérifie aussi les nouvelles versions. */
const UPDATE_CHECK_MS = 60 * 60_000;

/**
 * Service worker de la PWA : précache de la coquille seulement. Une nouvelle version attend l'accord
 * de l'utilisateur, car la mise à jour recharge la page et ferait perdre une saisie en cours.
 */
export function UpdatePrompt() {
  const { t } = useTranslation();
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      setInterval(() => {
        if (navigator.onLine) void registration.update();
      }, UPDATE_CHECK_MS);
    },
  });

  if (!needRefresh) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-2 bg-info-bg px-4 py-2 text-info-fg md:flex-row md:gap-4"
    >
      <p className="flex items-center gap-2 text-center text-sm font-medium">
        <RefreshCw aria-hidden className="size-4 shrink-0" strokeWidth={2} />
        {t('banners.updateAvailable', { app: env.appName })}
      </p>
      <div className="flex gap-2">
        <Button variant="secondary" onClick={() => void updateServiceWorker(true)}>
          {t('banners.updateNow')}
        </Button>
        <Button
          variant="ghost"
          onClick={() => {
            setNeedRefresh(false);
          }}
        >
          {t('banners.updateLater')}
        </Button>
      </div>
    </div>
  );
}
