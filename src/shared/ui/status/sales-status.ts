import type { components } from '@/shared/api/schema';
import type { StatusKey } from './status-map';

type QuoteStatus = components['schemas']['QuoteStatus'];
type SalesOrderStatus = components['schemas']['SalesOrderStatus'];
type DeliveryNoteStatus = components['schemas']['DeliveryNoteStatus'];
type InvoiceStatus = components['schemas']['InvoiceStatus'];

const QUOTE_BADGE: Record<QuoteStatus, StatusKey> = {
  DRAFT: 'quoteDraft',
  SENT: 'quoteSent',
  ACCEPTED: 'quoteAccepted',
  REFUSED: 'quoteRefused',
  EXPIRED: 'quoteExpired',
  CONVERTED: 'quoteConverted',
  CANCELLED: 'quoteCancelled',
};

/**
 * Badge d'un devis. L'API garde `status: SENT` pour un devis expiré et signale l'expiration par
 * `isExpired` : le statut EXPIRED n'est jamais posé.
 */
export function quoteBadge(quote: { status: QuoteStatus; isExpired: boolean }): StatusKey {
  return quote.isExpired && quote.status === 'SENT' ? 'quoteExpired' : QUOTE_BADGE[quote.status];
}

export const ORDER_BADGE: Record<SalesOrderStatus, StatusKey> = {
  CONFIRMED: 'orderConfirmed',
  PARTIALLY_DELIVERED: 'orderPartiallyDelivered',
  DELIVERED: 'orderDelivered',
  CANCELLED: 'orderCancelled',
};

export const DELIVERY_BADGE: Record<DeliveryNoteStatus, StatusKey> = {
  PREPARED: 'deliveryPrepared',
  DELIVERED: 'deliveryDelivered',
  CANCELLED: 'deliveryCancelled',
};

export const INVOICE_BADGE: Record<InvoiceStatus, StatusKey> = {
  DRAFT: 'invoiceDraft',
  ISSUED: 'invoiceIssued',
  PARTIALLY_PAID: 'invoicePartiallyPaid',
  PAID: 'invoicePaid',
  CANCELLED: 'invoiceCancelled',
};

/**
 * Badge d'une facture. L'API n'a pas de statut « En retard » : une facture émise ou payée en partie
 * dont l'échéance est passée porte `isOverdue` (cahier §6.4 : statut « En retard »).
 */
/** Factures à encaisser : émises et payées en partie (`?status=ISSUED,PARTIALLY_PAID`). */
export const UNPAID_INVOICE_STATUSES = [
  'ISSUED',
  'PARTIALLY_PAID',
] as const satisfies readonly InvoiceStatus[];

export function invoiceBadge(invoice: { status: InvoiceStatus; isOverdue: boolean }): StatusKey {
  const open = UNPAID_INVOICE_STATUSES.some((status) => status === invoice.status);
  return open && invoice.isOverdue ? 'invoiceOverdue' : INVOICE_BADGE[invoice.status];
}
