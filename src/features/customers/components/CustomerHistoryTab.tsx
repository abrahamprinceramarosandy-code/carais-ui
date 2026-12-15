import {
  Banknote,
  CalendarClock,
  ChevronRight,
  ClipboardList,
  FileText,
  History,
  type LucideIcon,
  MessageCircle,
  NotebookPen,
  Phone,
  ReceiptText,
  Truck,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useMoney } from '@/shared/hooks/useMoney';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { formatDate } from '@/shared/lib/format/date';
import { LIST_PAGE_SIZE } from '@/shared/lib/url-list';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { FilterChip } from '@/shared/ui/FilterChip';
import { Pagination } from '@/shared/ui/Pagination';
import { Skeleton } from '@/shared/ui/Skeleton';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { useCustomerTimeline } from '../api/queries';
import type { TimelineEvent, TimelineEventType } from '../api/types';
import {
  isTimelineFilter,
  TIMELINE_FILTER_ORDER,
  type TimelineFilter,
  timelineBadge,
  timelineHref,
  timelineTypes,
} from '../lib/timeline';

const ICONS: Record<TimelineEventType, LucideIcon> = {
  QUOTE: FileText,
  SALES_ORDER: ClipboardList,
  DELIVERY_NOTE: Truck,
  INVOICE: ReceiptText,
  PAYMENT: Banknote,
  REMINDER: MessageCircle,
  CALL: Phone,
  NOTE: NotebookPen,
  PROMISE: CalendarClock,
};

function TimelineRow({ event }: { event: TimelineEvent }) {
  const { t } = useTranslation('customers');
  const money = useMoney();
  const Icon = ICONS[event.type];
  const badge = timelineBadge(event);
  const href = timelineHref(event.document);
  const date = formatDate(event.date);

  const content = (
    <>
      <span
        aria-hidden
        className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-alt text-text-secondary"
      >
        <Icon className="size-4.5" strokeWidth={1.8} />
      </span>
      {/* Téléphone : montant et badge sous le texte (le titre garde toute la largeur) ; à droite à partir de 640 px */}
      <span className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:justify-between sm:gap-3">
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="font-semibold text-text">{event.title}</span>
          {event.message && <span className="line-clamp-2 text-sm text-text-secondary">{event.message}</span>}
          <span className="text-xs text-text-secondary tabular-nums">
            {event.user ? t('detail.history.dateBy', { date, user: event.user }) : date}
          </span>
        </span>
        {(event.amount != null || badge) && (
          <span className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end sm:gap-1.5">
            {event.amount != null && (
              <span className="font-semibold text-text tabular-nums">{money.format(event.amount)}</span>
            )}
            {badge && <StatusBadge status={badge} />}
          </span>
        )}
      </span>
      {href && (
        <ChevronRight aria-hidden className="mt-2.5 size-4 shrink-0 text-text-secondary" strokeWidth={2} />
      )}
    </>
  );

  const rowClass = 'flex items-start gap-3 px-4 py-3 md:px-6';
  return (
    <li>
      {href ? (
        <Link
          to={href}
          aria-label={t('detail.history.rowLabel', { title: event.title, date })}
          className={`${rowClass} min-h-14 transition-colors hover:bg-surface-alt`}
        >
          {content}
        </Link>
      ) : (
        <div className={rowClass}>{content}</div>
      )}
    </li>
  );
}

interface CustomerHistoryTabProps {
  customerId: string;
  /** Le rôle voit les ventes (sinon l'onglet ne charge rien). */
  canViewSales: boolean;
  canCreateQuote: boolean;
}

/**
 * Historique du client : devis, commandes, livraisons, factures, paiements, relances, appels, notes et
 * promesses, plus récent d'abord, avec un lien vers le document. Filtre et page dans l'URL (?evenements=&page=).
 */
export function CustomerHistoryTab({ customerId, canViewSales, canCreateQuote }: CustomerHistoryTabProps) {
  const { t } = useTranslation('customers');
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const [params, setParams] = useSearchParams();
  const filterParam = params.get('evenements');
  const filter: TimelineFilter = isTimelineFilter(filterParam) ? filterParam : 'all';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const types = timelineTypes(filter);
  const timeline = useCustomerTimeline(
    customerId,
    { page, pageSize: LIST_PAGE_SIZE, ...(types ? { types } : {}) },
    canViewSales,
  );

  const update = (next: { filter?: TimelineFilter; page?: number }) => {
    setParams(
      (current) => {
        const result = new URLSearchParams(current);
        const nextFilter = next.filter ?? filter;
        if (nextFilter === 'all') result.delete('evenements');
        else result.set('evenements', nextFilter);
        const nextPage = next.page ?? 1;
        if (nextPage > 1) result.set('page', String(nextPage));
        else result.delete('page');
        return result;
      },
      { replace: true },
    );
  };

  if (!canViewSales) return null;

  let body;
  if (timeline.isPending) {
    body = (
      <div aria-busy className="flex flex-col gap-2 p-4 md:p-6">
        {[0, 1, 2, 3].map((index) => (
          <Skeleton key={index} className="h-14 w-full" />
        ))}
      </div>
    );
  } else if (timeline.isError) {
    body = (
      <ErrorState
        title={t('detail.history.error')}
        message={getErrorMessage(timeline.error)}
        onRetry={() => void timeline.refetch()}
        retrying={timeline.isRefetching}
      />
    );
  } else if (timeline.data.items.length === 0) {
    body =
      filter === 'all' ? (
        <EmptyState
          icon={History}
          title={t('detail.history.empty')}
          description={t('detail.history.emptyDescription')}
          action={
            canCreateQuote ? (
              <ButtonLink
                to={`/ventes/devis/nouveau?client=${customerId}`}
                variant="secondary"
                disabled={!online}
              >
                {t('detail.history.emptyAction')}
              </ButtonLink>
            ) : undefined
          }
        />
      ) : (
        <p className="px-4 py-10 text-center text-sm text-text-secondary md:px-6">
          {t('detail.history.emptyFiltered')}
        </p>
      );
  } else {
    const { items, total } = timeline.data;
    body = (
      <>
        <ul
          aria-label={t('detail.history.caption')}
          aria-busy={timeline.isPlaceholderData}
          className="divide-y divide-border-subtle"
        >
          {items.map((event) => (
            <TimelineRow key={`${event.type}:${event.id}`} event={event} />
          ))}
        </ul>
        <div className="border-t border-border-subtle px-4 py-3 md:px-6">
          <Pagination
            page={page}
            pageSize={LIST_PAGE_SIZE}
            total={total}
            onPageChange={(next) => {
              update({ page: next });
            }}
          />
        </div>
      </>
    );
  }

  return (
    <div className="flex flex-col">
      <div
        role="group"
        aria-label={t('detail.history.filters.label')}
        className="flex flex-wrap gap-2 border-b border-border-subtle px-4 py-3 md:px-6"
      >
        {TIMELINE_FILTER_ORDER.map((value) => (
          <FilterChip
            key={value}
            active={filter === value}
            onClick={() => {
              update({ filter: value });
            }}
          >
            {t(`detail.history.filters.${value}`)}
          </FilterChip>
        ))}
      </div>
      {body}
    </div>
  );
}
