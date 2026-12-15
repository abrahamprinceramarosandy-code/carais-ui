import { useTranslation } from 'react-i18next';
import { Logo } from './Logo';
import { Spinner } from './Spinner';

/** Affiché pendant la vérification de la session. */
export function FullPageLoader() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 bg-canvas">
      <Logo variant="symbol" decorative className="h-12" />
      <p className="flex items-center gap-2 text-sm text-text-secondary">
        <Spinner className="size-4" />
        {t('status.loading')}
      </p>
    </div>
  );
}
