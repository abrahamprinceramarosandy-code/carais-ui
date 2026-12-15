import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useMoney } from '@/shared/hooks/useMoney';
import { formatDate } from '@/shared/lib/format/date';
import { Skeleton } from '@/shared/ui/Skeleton';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import type { StatusKey } from '@/shared/ui/status/status-map';
import { PRICE_REQUEST_BADGE, PURCHASE_ORDER_BADGE, RECEIPT_BADGE } from '@/shared/ui/status/purchase-status';
import { TextLink } from '@/shared/ui/TextLink';
import { useGoodsReceipts, usePriceRequests, usePurchaseOrders } from '../api/queries';

/** Derniers documents de chaque type ; « Voir tout » ouvre la liste filtrée sur le fournisseur. */
const RECENT = 5;

interface HistoryRow {
  id: string;
  href: string;
  number: string;
  date: string;
  badge: StatusKey;
  amount?: string;
}

interface HistorySectionProps {
  title: string;
  query: { isPending: boolean; isError: boolean; data?: { total: number } };
  rows: readonly HistoryRow[];
  moreHref: string;
}

function HistorySection({ title, query, rows, moreHref }: HistorySectionProps) {
  const { t } = useTranslation('purchases');
  let body: ReactNode;
  if (query.isPending) body = <Skeleton className="h-16 w-full" />;
  else if (query.isError) body = <p className="text-sm text-danger-fg">{t('suppliers.history.error')}</p>;
  else if (rows.length === 0)
    body = <p className="text-sm text-text-secondary">{t('suppliers.history.empty')}</p>;
  else
    body = (
      <ul className="divide-y divide-border-subtle rounded-control border border-border">
        {rows.map((row) => (
          <li key={row.id}>
            <Link
              to={row.href}
              className="flex min-h-14 items-center justify-between gap-3 px-3.5 py-2 transition-colors hover:bg-surface-alt"
            >
              <span className="flex min-w-0 flex-col">
                <span className="font-semibold text-text tabular-nums">{row.number}</span>
                <span className="text-xs text-text-secondary tabular-nums">{row.date}</span>
              </span>
              <span className="flex shrink-0 items-center gap-3">
                {row.amount && (
                  <span className="text-sm font-semibold text-text tabular-nums">{row.amount}</span>
                )}
                <StatusBadge status={row.badge} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    );

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-md font-semibold text-text">{title}</h3>
        {(query.data?.total ?? 0) > RECENT && (
          <TextLink to={moreHref}>{t('suppliers.history.more')}</TextLink>
        )}
      </div>
      {body}
    </section>
  );
}

/** Onglet Historique : demandes de prix, commandes et réceptions du fournisseur. */
export function SupplierHistoryTab({ supplierId }: { supplierId: string }) {
  const { t } = useTranslation('purchases');
  const money = useMoney();
  const query = { supplierId, page: 1, pageSize: RECENT };
  const requests = usePriceRequests(query);
  const orders = usePurchaseOrders(query);
  const receipts = useGoodsReceipts(query);
  const filter = `?fournisseur=${supplierId}`;

  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <HistorySection
        title={t('suppliers.history.priceRequests')}
        query={requests}
        moreHref={`/achats/demandes-de-prix${filter}`}
        rows={(requests.data?.items ?? []).map((request) => ({
          id: request.id,
          href: `/achats/demandes-de-prix/${request.id}`,
          number: request.number,
          date: formatDate(request.createdAt),
          badge: PRICE_REQUEST_BADGE[request.status],
        }))}
      />
      <HistorySection
        title={t('suppliers.history.orders')}
        query={orders}
        moreHref={`/achats/bons-de-commande${filter}`}
        rows={(orders.data?.items ?? []).map((order) => ({
          id: order.id,
          href: `/achats/bons-de-commande/${order.id}`,
          number: order.number,
          date: formatDate(order.orderDate),
          badge: PURCHASE_ORDER_BADGE[order.status],
          amount: money.format(order.total),
        }))}
      />
      <HistorySection
        title={t('suppliers.history.receipts')}
        query={receipts}
        moreHref={`/achats/receptions${filter}`}
        rows={(receipts.data?.items ?? []).map((receipt) => ({
          id: receipt.id,
          href: `/achats/receptions/${receipt.id}`,
          number: receipt.number,
          date: formatDate(receipt.receivedDate),
          badge: RECEIPT_BADGE[receipt.status],
        }))}
      />
    </div>
  );
}
