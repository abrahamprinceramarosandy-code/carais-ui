import { CalendarClock, HandCoins, TriangleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useMoney } from '@/shared/hooks/useMoney';
import { formatDate, todayIsoDate } from '@/shared/lib/format/date';
import { cn } from '@/shared/lib/cn';
import { Card } from '@/shared/ui/Card';
import { Skeleton } from '@/shared/ui/Skeleton';
import { useCollectionAgenda } from '../api/queries';
import type { AgendaItem } from '../api/types';

const ICONS = { FOLLOW_UP: CalendarClock, PROMISE_DUE: HandCoins, PROMISE_BROKEN: TriangleAlert } as const;

/**
 * « À faire aujourd'hui » : rappels prévus, paiements promis et promesses non tenues.
 * Un clic ouvre le client.
 */
export function AgendaCard({ clientHref }: { clientHref: (customerId: string) => string }) {
  const { t } = useTranslation('collections');
  const money = useMoney();
  const getErrorMessage = useErrorMessage();
  const agenda = useCollectionAgenda(todayIsoDate());
  const items = agenda.data?.items ?? [];

  const detail = (item: AgendaItem) =>
    item.promise
      ? t('agenda.promise', {
          amount: money.format(item.promise.amount),
          date: formatDate(item.promise.promisedDate),
        })
      : (item.action?.nextActionNote ?? t('agenda.followUp', { date: formatDate(item.date) }));

  let body;
  if (agenda.isPending) {
    body = (
      <div aria-busy className="flex flex-col gap-2">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  } else if (agenda.isError) {
    body = (
      <p className="text-sm text-danger-fg">{`${t('agenda.error')} ${getErrorMessage(agenda.error)}`}</p>
    );
  } else if (items.length === 0) {
    body = <p className="text-sm text-text-secondary">{t('agenda.empty')}</p>;
  } else {
    body = (
      <ul className="flex flex-col divide-y divide-border-subtle">
        {items.map((item) => {
          const Icon = ICONS[item.kind];
          return (
            // Deux promesses d'un client peuvent tomber le même jour : la promesse distingue la ligne
            <li key={`${item.kind}-${item.customer.id}-${item.promise?.id ?? item.date}`}>
              <Link
                to={clientHref(item.customer.id)}
                aria-label={t('agenda.open', { name: item.customer.name })}
                className="flex min-h-12 items-start gap-3 py-2.5 hover:bg-surface-alt"
              >
                <Icon
                  aria-hidden
                  className={cn(
                    'mt-0.5 size-4.5 shrink-0',
                    item.kind === 'PROMISE_BROKEN' || item.isLate ? 'text-danger' : 'text-info',
                  )}
                  strokeWidth={1.8}
                />
                <span className="flex min-w-0 flex-col">
                  <span className="font-semibold text-text">{item.customer.name}</span>
                  <span className="text-sm text-text-secondary">
                    {t(`agenda.kinds.${item.kind}`)} · {detail(item)}
                  </span>
                </span>
                {item.isLate && (
                  <span className="ml-auto shrink-0 rounded-pill bg-danger-bg px-2 py-0.5 text-xs font-semibold text-danger-fg">
                    {t('agenda.late')}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <Card className="flex flex-col gap-3 p-4 md:p-5">
      <h2 className="text-base font-semibold text-text">{t('agenda.title')}</h2>
      {body}
    </Card>
  );
}
