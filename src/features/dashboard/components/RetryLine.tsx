import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/Button';

/** Erreur d'un bloc de l'accueil : message court + « Réessayer », sans masquer le reste de la page. */
export function RetryLine({ message, onRetry }: { message: string; onRetry: () => void }) {
  const { t } = useTranslation();
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 px-4 py-4 md:px-5">
      <p className="text-sm text-danger-fg">{message}</p>
      <Button variant="secondary" size="sm" onClick={onRetry}>
        {t('actions.retry')}
      </Button>
    </div>
  );
}
