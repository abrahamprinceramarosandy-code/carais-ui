import { PROMISE_BADGE } from '@/shared/ui/status/collection-status';
import { DELIVERY_BADGE, invoiceBadge, ORDER_BADGE, quoteBadge } from '@/shared/ui/status/sales-status';
import type { StatusKey } from '@/shared/ui/status/status-map';
import type { TimelineDocument, TimelineEvent, TimelineEventType } from '../api/types';

/** Familles d'événements filtrables (paramètre `types` de l'API, valeurs séparées par des virgules). */
export const TIMELINE_FILTERS = {
  all: null,
  documents: ['QUOTE', 'SALES_ORDER', 'DELIVERY_NOTE', 'INVOICE'],
  payments: ['PAYMENT'],
  collection: ['REMINDER', 'CALL', 'NOTE', 'PROMISE'],
} as const satisfies Record<string, readonly TimelineEventType[] | null>;

export type TimelineFilter = keyof typeof TIMELINE_FILTERS;

/** Ordre des pastilles de filtre. */
export const TIMELINE_FILTER_ORDER = [
  'all',
  'documents',
  'payments',
  'collection',
] as const satisfies readonly TimelineFilter[];

export function isTimelineFilter(value: string | null): value is TimelineFilter {
  return value !== null && Object.hasOwn(TIMELINE_FILTERS, value);
}

/** Valeur du paramètre `types` (undefined = tous les événements). */
export function timelineTypes(filter: TimelineFilter): string | undefined {
  const types = TIMELINE_FILTERS[filter];
  return types === null ? undefined : types.join(',');
}

const PAYMENT_BADGE = { RECEIVED: 'paymentRecorded', CANCELLED: 'paymentCancelled' } as const;

/** Badge d'un statut connu de la table (le statut de l'historique est un texte libre côté contrat). */
function lookup(map: Readonly<Record<string, StatusKey>>, status: string): StatusKey | null {
  return Object.entries(map).find(([key]) => key === status)?.[1] ?? null;
}

// Mêmes badges que les listes ; ni « Expiré » ni « En retard » ici (l'historique ne renvoie ni isExpired ni isOverdue)
const QUOTE_BADGE: Readonly<Record<string, StatusKey>> = {
  DRAFT: quoteBadge({ status: 'DRAFT', isExpired: false }),
  SENT: quoteBadge({ status: 'SENT', isExpired: false }),
  ACCEPTED: quoteBadge({ status: 'ACCEPTED', isExpired: false }),
  REFUSED: quoteBadge({ status: 'REFUSED', isExpired: false }),
  EXPIRED: quoteBadge({ status: 'EXPIRED', isExpired: false }),
  CONVERTED: quoteBadge({ status: 'CONVERTED', isExpired: false }),
  CANCELLED: quoteBadge({ status: 'CANCELLED', isExpired: false }),
};
const INVOICE_BADGE: Readonly<Record<string, StatusKey>> = {
  DRAFT: invoiceBadge({ status: 'DRAFT', isOverdue: false }),
  ISSUED: invoiceBadge({ status: 'ISSUED', isOverdue: false }),
  PARTIALLY_PAID: invoiceBadge({ status: 'PARTIALLY_PAID', isOverdue: false }),
  PAID: invoiceBadge({ status: 'PAID', isOverdue: false }),
  CANCELLED: invoiceBadge({ status: 'CANCELLED', isOverdue: false }),
};
const BADGES: Partial<Record<TimelineEventType, Readonly<Record<string, StatusKey>>>> = {
  QUOTE: QUOTE_BADGE,
  SALES_ORDER: ORDER_BADGE,
  DELIVERY_NOTE: DELIVERY_BADGE,
  INVOICE: INVOICE_BADGE,
  PAYMENT: PAYMENT_BADGE,
  PROMISE: PROMISE_BADGE,
};

/**
 * Badge d'un événement d'après son type et son statut ; null pour une action sans statut (relance, appel, note) ou un
 * statut inconnu. Une facture n'indique pas ici son retard (l'historique ne renvoie pas `isOverdue`).
 */
export function timelineBadge(event: TimelineEvent): StatusKey | null {
  const map = BADGES[event.type];
  return map && event.status ? lookup(map, event.status) : null;
}

const DOCUMENT_PATHS: Record<TimelineDocument['type'], string> = {
  QUOTE: '/ventes/devis',
  SALES_ORDER: '/ventes/commandes',
  DELIVERY_NOTE: '/ventes/livraisons',
  INVOICE: '/ventes/factures',
};

/** Fiche à ouvrir : le document lui-même, ou la facture d'un paiement, d'une relance ou d'une promesse. */
export function timelineHref(document: TimelineDocument | null | undefined): string | null {
  return document ? `${DOCUMENT_PATHS[document.type]}/${document.id}` : null;
}
