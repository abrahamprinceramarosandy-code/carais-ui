import type { components } from '@/shared/api/schema';

type CollectionSummary = components['schemas']['CollectionSummaryDto'];
type ProductSummary = components['schemas']['ProductSummaryDto'];

export type AlertId =
  'overdueInvoices' | 'brokenPromises' | 'agendaToday' | 'restock' | 'overCredit' | 'dormant';

export interface BellAlert {
  id: AlertId;
  count: number;
  tone: 'danger' | 'warning' | 'info';
  /** Liste déjà filtrée sur l'alerte. */
  href: string;
}

export interface AlertSources {
  /** Absent : rôle sans recouvrement, ou pas encore chargé. */
  collection?: CollectionSummary;
  stock?: ProductSummary;
  /** Clients actifs au-delà de leur plafond d'encours. */
  overCreditCount?: number;
}

/** Alertes de la cloche, de la plus urgente à la moins urgente ; seules celles qui comptent au moins un élément. */
export function buildAlerts({ collection, stock, overCreditCount }: AlertSources): BellAlert[] {
  const alerts: BellAlert[] = [
    {
      id: 'overdueInvoices',
      count: collection?.overdueInvoiceCount ?? 0,
      tone: 'danger',
      href: '/a-encaisser',
    },
    {
      id: 'brokenPromises',
      count: collection?.brokenPromises.count ?? 0,
      tone: 'danger',
      href: '/a-encaisser',
    },
    { id: 'agendaToday', count: collection?.agendaCount ?? 0, tone: 'info', href: '/a-encaisser' },
    {
      id: 'restock',
      count: (stock?.lowCount ?? 0) + (stock?.outCount ?? 0),
      tone: 'warning',
      href: '/stock?etat=a-commander',
    },
    { id: 'overCredit', count: overCreditCount ?? 0, tone: 'warning', href: '/clients?plafond=1' },
    { id: 'dormant', count: stock?.dormantCount ?? 0, tone: 'info', href: '/stock?etat=dormants' },
  ];
  return alerts.filter((alert) => alert.count > 0);
}
