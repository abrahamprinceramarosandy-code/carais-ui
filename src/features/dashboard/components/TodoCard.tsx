import {
  CalendarClock,
  ChevronRight,
  FileCheck2,
  HandCoins,
  type LucideIcon,
  Package,
  TriangleAlert,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { useMoney } from '@/shared/hooks/useMoney';
import { cn } from '@/shared/lib/cn';
import { formatDate, todayIsoDate } from '@/shared/lib/format/date';
import { formatQuantityWithUnit } from '@/shared/lib/format/quantity';
import { Card } from '@/shared/ui/Card';
import { Skeleton } from '@/shared/ui/Skeleton';
import { useAcceptedQuotes, useAgenda, useStockAlerts } from '../api/queries';
import type { AcceptedQuote, AgendaItem, StockAlert } from '../api/types';
import { RetryLine } from './RetryLine';

type Tone = 'danger' | 'warning' | 'info';

interface TodoItem {
  id: string;
  icon: LucideIcon;
  tone: Tone;
  title: string;
  detail: string;
  action: string;
  to: string;
  late?: boolean;
}

const TONES: Record<Tone, string> = {
  danger: 'bg-danger-bg text-danger',
  warning: 'bg-warning-bg text-warning',
  info: 'bg-info-bg text-info',
};

/** Ruptures puis produits sous le seuil : trois suffisent ici, la liste complète est dans le stock. */
const STOCK_TODO = 3;

function TodoRow({ item }: { item: TodoItem }) {
  const { t } = useTranslation('dashboard');
  const Icon = item.icon;
  return (
    <li className="relative flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-alt md:px-5">
      <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-item', TONES[item.tone])}>
        <Icon aria-hidden className="size-4.5" strokeWidth={1.8} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <Link
          to={item.to}
          aria-label={t('todo.actionLabel', { action: item.action, title: item.title })}
          className="font-semibold text-text after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ink"
        >
          {item.title}
        </Link>
        <span className="text-sm text-text-secondary">{item.detail}</span>
      </span>
      {item.late && (
        <span className="hidden shrink-0 rounded-pill bg-danger-bg px-2 py-0.5 text-xs font-semibold text-danger-fg sm:inline">
          {t('todo.late')}
        </span>
      )}
      {/* Même destination que la ligne : repère visuel seulement (le lien de la ligne porte l'action) */}
      <span
        aria-hidden
        className="hidden min-h-9 shrink-0 items-center rounded-control border border-border-strong px-3.5 text-sm font-semibold text-text md:inline-flex"
      >
        {item.action}
      </span>
      <ChevronRight aria-hidden className="size-5 shrink-0 text-text-tertiary md:hidden" strokeWidth={1.8} />
    </li>
  );
}

/**
 * « À faire aujourd'hui » : un fait + une action. Relances et promesses du jour (recouvrement),
 * devis acceptés à transformer en commande, produits à commander.
 */
export function TodoCard({ withStock }: { withStock: boolean }) {
  const { t } = useTranslation('dashboard');
  const money = useMoney();
  const { role } = useCurrentUser();
  const canRemind = can(role, 'collections.edit');
  const canOrder = can(role, 'purchases.edit');
  const agenda = useAgenda(todayIsoDate(), can(role, 'collections.view'));
  const quotes = useAcceptedQuotes(can(role, 'sales.edit'));
  const alerts = useStockAlerts(withStock);
  // Requêtes désactivées pour le rôle : ignorées
  const sources = [
    { query: agenda, enabled: can(role, 'collections.view') },
    { query: quotes, enabled: can(role, 'sales.edit') },
    { query: alerts, enabled: withStock },
  ]
    .filter((source) => source.enabled)
    .map((source) => source.query);

  const fromAgenda = (item: AgendaItem): TodoItem => {
    const name = item.customer.name;
    const id = `agenda-${item.kind}-${item.customer.id}-${item.date}`;
    const to = `/a-encaisser?client=${item.customer.id}`;
    const promise = item.promise
      ? t('todo.promiseDetail', {
          amount: money.format(item.promise.amount),
          date: formatDate(item.promise.promisedDate),
        })
      : '';
    if (item.kind === 'PROMISE_DUE') {
      return {
        id,
        icon: HandCoins,
        tone: 'warning',
        title: t('todo.promiseDue', { name }),
        detail: promise,
        action: canRemind ? t('todo.pay') : t('todo.open'),
        to,
        late: item.isLate,
      };
    }
    const broken = item.kind === 'PROMISE_BROKEN';
    let detail = promise;
    if (!broken) {
      detail =
        item.overdueAmount > 0
          ? t('todo.followUpDetail', { amount: money.format(item.overdueAmount) })
          : t('todo.followUpNoOverdue', { amount: money.format(item.balance) });
    }
    return {
      id,
      icon: broken ? TriangleAlert : CalendarClock,
      tone: 'danger',
      title: broken ? t('todo.promiseBroken', { name }) : t('todo.followUp', { name }),
      detail,
      action: canRemind ? t('todo.remind') : t('todo.open'),
      to,
      late: item.isLate,
    };
  };

  const fromQuote = (quote: AcceptedQuote): TodoItem => ({
    id: `quote-${quote.id}`,
    icon: FileCheck2,
    tone: 'info',
    title: t('todo.quoteAccepted', { name: quote.customer.name, number: quote.number }),
    detail: t('todo.quoteDetail', { amount: money.format(quote.total) }),
    action: t('todo.convert'),
    to: `/ventes/devis/${quote.id}`,
  });

  const fromAlert = (alert: StockAlert): TodoItem => {
    const unit = alert.product.unit ?? '';
    const quantity = (value: number) => (unit ? formatQuantityWithUnit(value, unit) : String(value));
    const onOrder = alert.onOrder > 0 ? ` · ${t('todo.onOrder', { quantity: quantity(alert.onOrder) })}` : '';
    return {
      id: `stock-${alert.product.id}`,
      icon: Package,
      tone: alert.status === 'OUT' ? 'danger' : 'warning',
      title:
        alert.status === 'OUT'
          ? t('todo.outOfStock', { name: alert.product.name })
          : t('todo.lowStock', { name: alert.product.name, quantity: quantity(alert.stockQuantity) }),
      detail: `${t('todo.stockDetail', { threshold: quantity(alert.alertThreshold) })}${onOrder}`,
      action: canOrder ? t('todo.order') : t('todo.open'),
      to: canOrder
        ? `/achats/demandes-de-prix/nouvelle?produit=${alert.product.id}`
        : `/stock/produits/${alert.product.id}`,
    };
  };

  const items = [
    ...(agenda.data?.items ?? []).map(fromAgenda),
    ...(quotes.data?.items ?? []).map(fromQuote),
    ...(alerts.data?.items ?? []).slice(0, STOCK_TODO).map(fromAlert),
  ];
  const pending = sources.some((query) => query.isPending);
  const failed = sources.filter((query) => query.isError);

  let body;
  if (pending) {
    body = (
      <div aria-busy className="flex flex-col gap-3 p-4 md:p-5">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  } else if (items.length > 0) {
    body = (
      <ul className="divide-y divide-border-subtle">
        {items.map((item) => (
          <TodoRow key={item.id} item={item} />
        ))}
      </ul>
    );
  } else if (failed.length === 0) {
    body = <p className="px-4 py-5 text-sm text-text-secondary md:px-5">{t('todo.empty')}</p>;
  }

  return (
    <Card className="flex flex-col">
      <div className="flex items-center justify-between gap-3 border-b border-border-subtle px-4 py-4 md:px-5">
        <h2 className="text-base font-semibold text-text">{t('todo.title')}</h2>
        {!pending && items.length > 0 && (
          <span className="text-sm text-text-secondary">{t('todo.count', { count: items.length })}</span>
        )}
      </div>
      {body}
      {!pending && failed.length > 0 && (
        <RetryLine
          message={t('todo.error')}
          onRetry={() => {
            for (const query of failed) void query.refetch();
          }}
        />
      )}
    </Card>
  );
}
