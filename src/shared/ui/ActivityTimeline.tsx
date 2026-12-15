import { useTranslation } from 'react-i18next';
import { formatDateTime } from '@/shared/lib/format/date';

/** Entrée du journal d'un document (`activity[]` des fiches de l'API). */
export interface ActivityEntry {
  id: string;
  action: string;
  details?: Record<string, unknown> | null;
  user?: string | null;
  createdAt: string;
}

interface ActivityTimelineProps<E extends ActivityEntry> {
  activity: readonly E[];
  /** Libellé d'une action, propre à chaque type de document. */
  describe: (entry: E) => string;
}

/** Journal d'un document : création, modifications, changements de statut (auteur et date). */
export function ActivityTimeline<E extends ActivityEntry>({ activity, describe }: ActivityTimelineProps<E>) {
  const { t } = useTranslation();

  if (activity.length === 0) return <p className="text-sm text-text-secondary">{t('activity.empty')}</p>;

  // Plus récent en premier
  return (
    <ol className="flex flex-col gap-4">
      {[...activity].reverse().map((entry) => {
        const reason: unknown = entry.details?.reason;
        return (
          <li key={entry.id} className="flex gap-3">
            <span aria-hidden className="mt-1.5 size-2 shrink-0 rounded-full bg-border-strong" />
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-sm font-medium text-text">{describe(entry)}</span>
              {typeof reason === 'string' && reason !== '' && (
                <span className="text-sm text-text-secondary">{reason}</span>
              )}
              <span className="text-xs text-text-secondary tabular-nums">
                {formatDateTime(entry.createdAt)}
                {entry.user ? ` · ${t('activity.by', { user: entry.user })}` : ''}
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
