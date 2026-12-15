import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Bell, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { cn } from '@/shared/lib/cn';
import { Skeleton } from '@/shared/ui/Skeleton';
import { useAlertSources } from '../api/queries';
import { type BellAlert, buildAlerts } from '../lib/alerts';

const ITEM =
  'flex min-h-11 cursor-pointer items-center gap-3 rounded-item px-3 py-2 text-sm text-text outline-none select-none data-highlighted:bg-surface-alt';

const DOT: Record<BellAlert['tone'], string> = {
  danger: 'bg-danger',
  warning: 'bg-warning',
  info: 'bg-info',
};

/** Au-delà, le compteur affiche « 9+ » pour garder la pastille lisible. */
const MAX_BADGE = 9;

/**
 * Cloche des alertes : factures en retard, promesses, relances du jour, stock à commander,
 * plafonds d'encours dépassés et produits dormants, selon le rôle. Chaque alerte ouvre la liste filtrée.
 */
export function AlertsBell() {
  const { t } = useTranslation();
  const { collection, stock, overCredit } = useAlertSources();
  const sources = [collection, stock, overCredit];
  const alerts = buildAlerts({
    collection: collection.data,
    stock: stock.data,
    overCreditCount: overCredit.data,
  });
  const loading = sources.some((query) => query.isLoading);
  const failed = sources.some((query) => query.isError && query.data === undefined);
  const count = alerts.length;

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        aria-label={count > 0 ? t('bell.label', { count }) : t('bell.labelNone')}
        className="relative flex size-11 shrink-0 items-center justify-center rounded-control border border-border bg-surface text-text transition-colors hover:bg-surface-alt"
      >
        <Bell aria-hidden className="size-5" strokeWidth={1.8} />
        {count > 0 && (
          <span
            aria-hidden
            className="absolute top-1 right-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-danger px-1 text-xs font-bold text-white tabular-nums"
          >
            {count > MAX_BADGE ? `${String(MAX_BADGE)}+` : count}
          </span>
        )}
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          collisionPadding={8}
          className="z-50 w-80 rounded-card border border-border bg-surface p-1.5 shadow-overlay"
        >
          <DropdownMenu.Label className="px-3 pt-2 pb-1.5 text-sm font-semibold text-text">
            {t('bell.title')}
          </DropdownMenu.Label>
          {alerts.map((alert) => (
            <DropdownMenu.Item key={alert.id} asChild className={ITEM}>
              <Link to={alert.href}>
                <span aria-hidden className={cn('size-2 shrink-0 rounded-full', DOT[alert.tone])} />
                {t(`bell.${alert.id}`, { count: alert.count })}
              </Link>
            </DropdownMenu.Item>
          ))}
          {loading && <Skeleton className="mx-3 my-2 h-5" />}
          {failed && (
            <DropdownMenu.Item
              className={cn(ITEM, 'text-danger-fg')}
              onSelect={(event) => {
                event.preventDefault();
                sources.forEach((query) => {
                  if (query.isError) void query.refetch();
                });
              }}
            >
              <RefreshCw aria-hidden className="size-4 shrink-0" strokeWidth={1.8} />
              {`${t('bell.error')} ${t('actions.retry')}`}
            </DropdownMenu.Item>
          )}
          {!loading && !failed && count === 0 && (
            <p className="px-3 pt-1 pb-3 text-sm text-text-secondary">{t('bell.none')}</p>
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
