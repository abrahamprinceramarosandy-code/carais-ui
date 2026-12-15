import { CircleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button';

export function ErrorState({
  title,
  message,
  onRetry,
  retrying = false,
  action,
}: {
  title: string;
  message?: string;
  onRetry?: () => void;
  retrying?: boolean;
  action?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div role="alert" className="flex flex-col items-center gap-4 px-4 py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-danger-bg text-danger">
        <CircleAlert aria-hidden className="size-6" strokeWidth={1.8} />
      </span>
      <div className="flex max-w-sm flex-col gap-1">
        <h2 className="text-base font-semibold text-text">{title}</h2>
        {message && <p className="text-sm text-text-secondary">{message}</p>}
      </div>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry} loading={retrying}>
          {t('actions.retry')}
        </Button>
      )}
      {action}
    </div>
  );
}
