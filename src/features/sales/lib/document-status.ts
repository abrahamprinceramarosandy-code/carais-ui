import type { DeliveryNoteStatus, InvoiceStatus, SalesOrder } from '../api/types';

export { DELIVERY_BADGE, invoiceBadge, ORDER_BADGE } from '@/shared/ui/status/sales-status';

/** Ce que l'on sait de la facture d'une commande (l'API ne l'indique pas sur la commande). */
/** Facture de la commande (`invoice` de l'API, factures annulées exclues). */
export type OrderInvoiceState = 'none' | 'invoiced';

export function orderInvoiceState(order: Pick<SalesOrder, 'invoice'>): OrderInvoiceState {
  return order.invoice ? 'invoiced' : 'none';
}

export interface OrderActions {
  edit: boolean;
  deliver: boolean;
  invoice: boolean;
  cancel: boolean;
}

/** Quantité encore à préparer : reste à livrer moins ce qui est déjà sur un BL préparé. */
export function remainingToPrepare(line: SalesOrder['lines'][number]): number {
  return Math.max(0, line.remainingQuantity - line.preparedQuantity);
}

/**
 * Transitions d'une commande :
 * - modifiable tant qu'aucun BL n'existe, même préparé ;
 * - un BL tant qu'il reste quelque chose à préparer ;
 * - une seule facture par commande ;
 * - annulable tant que rien n'est livré ni facturé (l'API refuse aussi tant qu'un brouillon de facture existe).
 */
export function orderActions(order: SalesOrder, invoice: OrderInvoiceState): OrderActions {
  const open = order.status === 'CONFIRMED' || order.status === 'PARTIALLY_DELIVERED';
  const hasDeliveryNote = order.deliveryNotes.some((note) => note.status !== 'CANCELLED');
  return {
    edit: order.status === 'CONFIRMED' && !hasDeliveryNote,
    deliver: open && order.lines.some((line) => remainingToPrepare(line) > 0),
    invoice: order.status !== 'CANCELLED' && invoice === 'none',
    cancel: order.status === 'CONFIRMED' && !hasDeliveryNote && invoice === 'none',
  };
}

export type OrderPrimaryAction = 'deliver' | 'invoice' | null;

/** Étape suivante : livrer (qui le peut), sinon facturer. */
export function orderPrimaryAction(
  actions: OrderActions,
  canDeliver: boolean,
  canInvoice: boolean,
): OrderPrimaryAction {
  if (actions.deliver && canDeliver) return 'deliver';
  if (actions.invoice && canInvoice) return 'invoice';
  return null;
}

export interface DeliveryNoteActions {
  edit: boolean;
  validate: boolean;
  cancel: boolean;
}

/** Un BL préparé se modifie, se valide (sortie de stock) ou s'annule ; un BL livré ne bouge plus. */
export function deliveryNoteActions(status: DeliveryNoteStatus): DeliveryNoteActions {
  const prepared = status === 'PREPARED';
  return { edit: prepared, validate: prepared, cancel: prepared };
}

export interface InvoiceActions {
  edit: boolean;
  validate: boolean;
  remove: boolean;
  pay: boolean;
  cancel: boolean;
}

/**
 * Facture : un brouillon se modifie, se valide ou se supprime ; une facture émise reçoit des paiements.
 * Toute facture validée et non annulée propose l'annulation (administrateur, motif obligatoire) : l'API la refuse
 * tant qu'un paiement est actif, et son message s'affiche dans la fenêtre de confirmation.
 */
export function invoiceActions(invoice: { status: InvoiceStatus }): InvoiceActions {
  const draft = invoice.status === 'DRAFT';
  const open = invoice.status === 'ISSUED' || invoice.status === 'PARTIALLY_PAID';
  return {
    edit: draft,
    validate: draft,
    remove: draft,
    pay: open,
    cancel: open || invoice.status === 'PAID',
  };
}
