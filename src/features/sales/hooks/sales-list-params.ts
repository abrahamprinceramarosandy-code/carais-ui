import type {
  DeliveryNoteListQuery,
  DeliveryNoteStatus,
  InvoiceListCounts,
  InvoiceListQuery,
  InvoiceStatus,
  PaymentListQuery,
  PaymentMethod,
  SalesOrderListQuery,
  SalesOrderStatus,
} from '../api/types';
import { baseListQuery, documentListCodec, type DocumentListState } from './document-list-params';

// Mots d'URL en français : /ventes/commandes?statut=livree

export const orderListCodec = documentListCodec<SalesOrderStatus>({
  CONFIRMED: 'confirmee',
  PARTIALLY_DELIVERED: 'livree-en-partie',
  DELIVERED: 'livree',
  CANCELLED: 'annulee',
});

export function toOrderQuery(state: DocumentListState<SalesOrderStatus>): SalesOrderListQuery {
  return { ...baseListQuery(state), ...(state.status ? { status: state.status } : {}) };
}

export const deliveryListCodec = documentListCodec<DeliveryNoteStatus>({
  PREPARED: 'prepare',
  DELIVERED: 'livre',
  CANCELLED: 'annule',
});

export function toDeliveryQuery(state: DocumentListState<DeliveryNoteStatus>): DeliveryNoteListQuery {
  return {
    ...baseListQuery(state),
    ...(state.status ? { status: state.status } : {}),
  };
}

/**
 * « En retard » et « À venir » ne sont pas des statuts de l'API : c'est le filtre `overdue` (factures à payer,
 * échues ou pas encore).
 */
export type InvoiceStatusFilter = InvoiceStatus | 'OVERDUE' | 'UPCOMING';

export const invoiceListCodec = documentListCodec<InvoiceStatusFilter>({
  DRAFT: 'brouillon',
  ISSUED: 'emise',
  PARTIALLY_PAID: 'payee-en-partie',
  PAID: 'payee',
  UPCOMING: 'a-venir',
  OVERDUE: 'en-retard',
  CANCELLED: 'annulee',
});

function invoiceFilter(status: InvoiceStatusFilter | ''): Pick<InvoiceListQuery, 'status' | 'overdue'> {
  if (status === 'OVERDUE') return { overdue: true };
  if (status === 'UPCOMING') return { overdue: false };
  return status ? { status: [status] } : {};
}

export function toInvoiceQuery(state: DocumentListState<InvoiceStatusFilter>): InvoiceListQuery {
  return { ...baseListQuery(state), ...invoiceFilter(state.status) };
}

/** Nombre de factures d'une pastille (compteurs de l'API : `overdue` et `upcoming` pour les deux filtres). */
export function invoiceFilterCount(
  counts: InvoiceListCounts | undefined,
  status: InvoiceStatusFilter,
): number | undefined {
  if (!counts) return undefined;
  if (status === 'OVERDUE') return counts.overdue;
  if (status === 'UPCOMING') return counts.upcoming;
  return counts[status];
}

/** Paiements : le filtre « état » de la liste porte sur le mode de paiement. */
export const paymentListCodec = documentListCodec<PaymentMethod>({
  CASH: 'especes',
  MVOLA: 'mvola',
  ORANGE_MONEY: 'orange-money',
  AIRTEL_MONEY: 'airtel-money',
  BANK_TRANSFER: 'virement',
  CHEQUE: 'cheque',
  OTHER: 'autre',
});

export function toPaymentQuery(state: DocumentListState<PaymentMethod>): PaymentListQuery {
  return {
    ...baseListQuery(state, { withSalesRep: false }),
    ...(state.status ? { method: state.status } : {}),
  };
}
