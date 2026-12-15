import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { useMoney } from '@/shared/hooks/useMoney';
import { formatPercent } from '@/shared/lib/format/percent';
import { vatContext } from '@/shared/lib/vat-context';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { KpiCard, type KpiTone } from '@/shared/ui/KpiCard';
import type { Dashboard } from '../api/types';
import type { KpiId } from '../lib/kpi-cards';
import type { DateRange, Period } from '../lib/period';
import { variationPercent } from '../lib/variation';

interface DashboardKpisProps {
  data: Dashboard;
  period: Period;
  range: DateRange;
  /** Cartes à afficher, dans l'ordre de l'écran (disponibles pour le rôle et choisies par la personne). */
  visible: readonly KpiId[];
}

/** « +12 % » / « −8 % » : évolution signée, ton selon le sens (une hausse des ventes est une bonne nouvelle). */
function variation(current: number, previous: number): { text: string; tone: KpiTone } | null {
  const value = variationPercent(current, previous);
  if (value === null) return null;
  return {
    text: `${value > 0 ? '+' : ''}${formatPercent(value)}`,
    tone: value > 0 ? 'success' : value < 0 ? 'danger' : 'default',
  };
}

/**
 * Indicateurs (cahier §6.8, et ceux ajoutés le 24/11) : chaque carte mène à la liste détaillée. Toutes les valeurs
 * viennent de l'API ; aucune n'est recalculée ici.
 */
export function DashboardKpis({ data, period, range, visible }: DashboardKpisProps) {
  const { t } = useTranslation('dashboard');
  const money = useMoney();
  const { role, company } = useCurrentUser();
  // Entreprise non assujettie : montants sans la mention « HT »
  const context = vatContext(company.vatSubject);
  const { sales, margin, stock, purchases } = data;
  const periodQuery = `du=${range.from}&au=${range.to}`;

  const amountCard = (
    id: KpiId,
    label: string,
    amount: number,
    to: string,
    detail?: ReactNode,
    tone?: KpiTone,
  ) => (
    <KpiCard
      key={id}
      label={label}
      value={money.amount(amount)}
      compactValue={money.compact(amount)}
      unit={money.suffix}
      detail={detail}
      detailTone={tone}
      to={to}
    />
  );

  const card = (id: KpiId): ReactNode => {
    switch (id) {
      case 'collect':
        return (
          sales && (
            <KpiCard
              key={id}
              // Téléphone : « À encaisser » en tête, sur toute la largeur
              className="order-first col-span-2 md:order-none md:col-span-1"
              highlight
              label={t('kpi.collect')}
              value={money.amount(sales.outstanding)}
              unit={money.suffix}
              detail={
                sales.overdueAmount > 0
                  ? t('kpi.collectOverdue', { amount: money.format(sales.overdueAmount) })
                  : t('kpi.collectNoOverdue')
              }
              to="/a-encaisser"
              cta={
                can(role, 'collections.view') && (
                  <ButtonLink to="/a-encaisser" tabIndex={-1} className="md:hidden">
                    {t('kpi.collectCta')}
                  </ButtonLink>
                )
              }
            />
          )
        );
      case 'revenue': {
        if (!sales) return null;
        const trend = variation(sales.revenue, sales.previousRevenue);
        return (
          <KpiCard
            key={id}
            className="md:order-first"
            label={t(`kpi.sales.${period}`)}
            value={money.amount(sales.revenue)}
            compactValue={money.compact(sales.revenue)}
            unit={money.suffix}
            detail={
              trend
                ? t('kpi.salesVariation', { variation: trend.text })
                : t('kpi.salesInvoices', { count: sales.invoiceCount, context })
            }
            detailTone={trend?.tone}
            to={`/ventes/factures?${periodQuery}`}
          />
        );
      }
      case 'revenueWithTax':
        return (
          sales &&
          amountCard(
            id,
            t('kpi.revenueWithTax'),
            sales.revenueWithTax,
            `/ventes/factures?${periodQuery}`,
            t('kpi.revenueWithTaxDetail', { count: sales.invoiceCount }),
          )
        );
      case 'collected': {
        if (!sales) return null;
        const trend = variation(sales.collected, sales.previousCollected);
        return amountCard(
          id,
          t('kpi.collected'),
          sales.collected,
          `/ventes/paiements?${periodQuery}`,
          trend ? t('kpi.collectedVariation', { variation: trend.text }) : t('kpi.collectedDetail'),
          trend?.tone,
        );
      }
      case 'margin':
        return (
          margin &&
          amountCard(
            id,
            t('kpi.margin'),
            margin.grossMargin,
            `/ventes/factures?${periodQuery}`,
            margin.marginRate != null
              ? t('kpi.marginRate', { rate: formatPercent(margin.marginRate), context })
              : undefined,
          )
        );
      case 'invoiceCount':
        return (
          sales && (
            <KpiCard
              key={id}
              label={t('kpi.invoiceCount')}
              value={t('kpi.invoiceCountValue', { count: sales.invoiceCount })}
              detail={t('kpi.invoiceCountDetail')}
              to={`/ventes/factures?${periodQuery}`}
            />
          )
        );
      case 'averageInvoice':
        return (
          sales &&
          amountCard(
            id,
            t('kpi.averageInvoice'),
            sales.averageInvoice,
            `/ventes/factures?${periodQuery}`,
            t('kpi.averageInvoiceDetail', { count: sales.invoiceCount, context }),
          )
        );
      case 'overCreditLimit':
        return (
          sales && (
            <KpiCard
              key={id}
              label={t('kpi.overCreditLimit')}
              value={t('kpi.customersValue', { count: sales.overCreditLimit })}
              detail={
                sales.overCreditLimit > 0 ? t('kpi.overCreditLimitDetail') : t('kpi.overCreditLimitNone')
              }
              detailTone={sales.overCreditLimit > 0 ? 'danger' : 'default'}
              to="/clients?plafond=1"
            />
          )
        );
      case 'restock': {
        if (!stock) return null;
        const count = stock.lowStockCount + stock.outOfStockCount;
        return (
          <KpiCard
            key={id}
            label={t('kpi.restock')}
            value={t('kpi.restockValue', { count })}
            detail={
              count === 0
                ? t('kpi.restockNone')
                : stock.outOfStockCount > 0
                  ? t('kpi.restockOut', { count: stock.outOfStockCount })
                  : undefined
            }
            detailTone={stock.outOfStockCount > 0 ? 'danger' : 'default'}
            to="/stock?etat=a-commander"
          />
        );
      }
      case 'stockValue':
        return (
          stock &&
          amountCard(
            id,
            t('kpi.stockValue'),
            stock.stockValue,
            '/stock',
            t('kpi.stockValueDetail', { count: stock.activeProducts }),
          )
        );
      case 'activeProducts':
        return (
          stock && (
            <KpiCard
              key={id}
              label={t('kpi.activeProducts')}
              value={t('kpi.restockValue', { count: stock.activeProducts })}
              detail={
                stock.dormantCount > 0
                  ? t('kpi.activeProductsDormant', { count: stock.dormantCount })
                  : t('kpi.activeProductsNoDormant')
              }
              to="/stock"
            />
          )
        );
      case 'purchases':
        return (
          purchases &&
          amountCard(
            id,
            t('kpi.purchases'),
            purchases.ordered.amount,
            `/achats/bons-de-commande?${periodQuery}`,
            t('kpi.purchasesDetail', { count: purchases.ordered.count, context }),
          )
        );
      case 'purchasesReceived':
        return (
          purchases &&
          amountCard(
            id,
            t('kpi.purchasesReceived'),
            purchases.receivedAmount,
            `/achats/receptions?statut=validee&${periodQuery}`,
            t('kpi.purchasesReceivedDetail', { count: purchases.receiptsValidated, context }),
          )
        );
      case 'ordersToReceive':
        return (
          purchases && (
            <KpiCard
              key={id}
              label={t('kpi.ordersToReceive')}
              value={t('kpi.ordersToReceiveValue', { count: purchases.ordersToReceive.count })}
              detail={
                purchases.lateOrders > 0
                  ? t('kpi.ordersToReceiveLate', { count: purchases.lateOrders })
                  : t('kpi.openOrdersDetail', { amount: money.format(purchases.ordersToReceive.amount) })
              }
              detailTone={purchases.lateOrders > 0 ? 'danger' : 'default'}
              to="/achats/bons-de-commande"
            />
          )
        );
      case 'receiptsValidated':
        return (
          purchases && (
            <KpiCard
              key={id}
              label={t('kpi.receiptsValidated')}
              value={t('kpi.receiptsValue', { count: purchases.receiptsValidated })}
              detail={
                purchases.draftReceipts > 0
                  ? t('kpi.receiptsDrafts', { count: purchases.draftReceipts })
                  : t('kpi.receiptsNoDraft')
              }
              to={`/achats/receptions?statut=validee&${periodQuery}`}
            />
          )
        );
      case 'openOrders':
        return (
          sales && (
            <KpiCard
              key={id}
              label={t('kpi.openOrders')}
              value={t('kpi.openOrdersValue', { count: sales.openOrders.count })}
              detail={t('kpi.openOrdersDetail', { amount: money.format(sales.openOrders.amount) })}
              to="/ventes/commandes?statut=confirmee"
            />
          )
        );
      case 'quotes':
        return (
          sales && (
            <KpiCard
              key={id}
              label={t('kpi.quotes')}
              value={t('kpi.quotesValue', { count: sales.quotes.count })}
              detail={
                sales.quoteConversionRate != null
                  ? t('kpi.quotesRate', { rate: formatPercent(sales.quoteConversionRate) })
                  : t('kpi.quotesNoRate')
              }
              to={`/ventes/devis?${periodQuery}`}
            />
          )
        );
    }
  };

  return (
    // Une seule grille : sur téléphone, « À encaisser » en tête puis les cartes deux par deux, sans trou
    <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">{visible.map(card)}</div>
  );
}
