import { CloudOff, LoaderCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { useServerWaking } from '@/shared/hooks/useServerWaking';

/** Bandeaux globaux : hors connexion, réveil du serveur gratuit. */
export function StatusBanners() {
  const { t } = useTranslation();
  const online = useOnlineStatus();
  const waking = useServerWaking();

  return (
    <div role="status" aria-live="polite" className="sticky top-0 z-50">
      {!online && (
        <p className="flex items-center justify-center gap-2 bg-warning-bg px-4 py-2 text-center text-sm font-medium text-warning-fg">
          <CloudOff aria-hidden className="size-4 shrink-0" strokeWidth={2} />
          {t('banners.offline')}
        </p>
      )}
      {online && waking && (
        <p className="flex items-center justify-center gap-2 bg-info-bg px-4 py-2 text-center text-sm font-medium text-info-fg">
          <LoaderCircle aria-hidden className="size-4 shrink-0 animate-spin" strokeWidth={2} />
          {t('banners.serverWaking')}
        </p>
      )}
    </div>
  );
}
