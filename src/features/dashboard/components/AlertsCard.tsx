import {
  ChevronRight,
  Clock,
  type LucideIcon,
  Package,
  PackageX,
  ReceiptText,
  ShieldAlert,
  TriangleAlert,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { formatDate } from '@/shared/lib/format/date';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { Skeleton } from '@/shared/ui/Skeleton';
import { useCollectionSummary, useDormantProducts } from '../api/queries';
import type { Dashboard } from '../api/types';
import { RetryLine } from './RetryLine';

interface AlertRow {
  id: string;
  icon: LucideIcon;
  label: string;
  to: string;
}

function AlertLink({ row }: { row: AlertRow }) {
  const Icon = row.icon;
  return (
    <li>
      <Link
        to={row.to}
        className="flex min-h-12 items-center gap-3 px-4 py-2.5 transition-colors hover:bg-surface-alt md:px-5"
      >
        <Icon aria-hidden className="size-4.5 shrink-0 text-danger" strokeWidth={1.8} />
        <span className="flex-1 text-sm font-semibold text-text">{row.label}</span>
        <ChevronRight aria-hidden className="size-5 shrink-0 text-text-tertiary" strokeWidth={1.8} />
      </Link>
    </li>
  );
}

/**
 * Bloc Alertes : factures en retard, produits sous le seuil, promesses non tenues, plafonds d'encours dépassés,
 * produits dormants, chacune vers sa liste. Le bouton « Préparez des promos pour cet article » reste désactivé :
 * aucune action prévue en V1.
 */
export function AlertsCard({ data }: { data: Dashboard }) {
  const { t } = useTranslation('dashboard');
  const { role } = useCurrentUser();
  const withCollections = can(role, 'collections.view');
  const summary = useCollectionSummary(withCollections);
  const withDormant = data.stock !== null && data.stock !== undefined && data.stock.dormantCount > 0;
  const dormant = useDormantProducts(withDormant);

  const rows: AlertRow[] = [];
  if (summary.data && summary.data.overdueInvoiceCount > 0) {
    rows.push({
      id: 'overdue',
      icon: ReceiptText,
      label: t('alerts.overdueInvoices', { count: summary.data.overdueInvoiceCount }),
      to: '/a-encaisser',
    });
  }
  if (data.stock) {
    const restock = data.stock.lowStockCount + data.stock.outOfStockCount;
    if (restock > 0) {
      rows.push({
        id: 'stock',
        icon: PackageX,
        label: t('alerts.lowStock', { count: restock }),
        to: '/stock?etat=a-commander',
      });
    }
  }
  if (summary.data && summary.data.brokenPromises.count > 0) {
    rows.push({
      id: 'promises',
      icon: TriangleAlert,
      label: t('alerts.brokenPromises', { count: summary.data.brokenPromises.count }),
      to: '/a-encaisser',
    });
  }
  if (data.sales && data.sales.overCreditLimit > 0 && can(role, 'customers.view')) {
    rows.push({
      id: 'credit',
      icon: ShieldAlert,
      label: t('alerts.overCredit', { count: data.sales.overCreditLimit }),
      to: '/clients?plafond=1',
    });
  }
  if (data.stock && data.stock.dormantCount > 0) {
    rows.push({
      id: 'dormant',
      icon: Clock,
      label: t('alerts.dormant', { count: data.stock.dormantCount }),
      to: '/stock?etat=dormants',
    });
  }

  const dormantItems = dormant.data?.items ?? [];

  return (
    <Card className="flex flex-col">
      <h2 className="border-b border-border-subtle px-4 py-4 text-base font-semibold text-text md:px-5">
        {t('alerts.title')}
      </h2>
      {withCollections && summary.isPending ? (
        <div aria-busy className="flex flex-col gap-3 p-4 md:p-5">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : rows.length > 0 ? (
        <ul className="divide-y divide-border-subtle">
          {rows.map((row) => (
            <AlertLink key={row.id} row={row} />
          ))}
        </ul>
      ) : (
        !summary.isError && (
          <p className="px-4 py-5 text-sm text-text-secondary md:px-5">{t('alerts.none')}</p>
        )
      )}
      {summary.isError && <RetryLine message={t('alerts.error')} onRetry={() => void summary.refetch()} />}
      {dormantItems.length > 0 && (
        <div className="flex flex-col border-t border-border-subtle">
          <h3 className="px-4 pt-4 text-sm font-semibold text-text md:px-5">{t('alerts.dormantTitle')}</h3>
          <ul className="divide-y divide-border-subtle">
            {dormantItems.map((product) => (
              <li
                key={product.id}
                className="flex flex-col gap-2 px-4 py-3 md:px-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="flex min-w-0 items-start gap-3">
                  <Package aria-hidden className="mt-0.5 size-4.5 shrink-0 text-warning" strokeWidth={1.8} />
                  <span className="flex min-w-0 flex-col">
                    <Link
                      to={`/stock/produits/${product.id}`}
                      className="truncate font-semibold text-text hover:underline"
                    >
                      {product.name}
                    </Link>
                    <span className="text-sm text-text-secondary">
                      {product.lastSaleDate
                        ? t('alerts.lastSale', { date: formatDate(product.lastSaleDate) })
                        : t('alerts.neverSold')}
                    </span>
                  </span>
                </span>
                {/* Cahier §6.5 : bouton prévu, action à définir (aucune promotion en V1) */}
                <Button
                  variant="secondary"
                  size="sm"
                  disabled
                  title={t('alerts.promoSoon')}
                  aria-label={t('alerts.promoLabel', { name: product.name })}
                  className="shrink-0 self-start sm:self-auto"
                >
                  {t('alerts.promo')}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
