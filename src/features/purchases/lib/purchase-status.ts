import { addQuantities } from '@/shared/lib/quantity-input';
import type {
  GoodsReceiptStatus,
  PriceRequestDetail,
  PriceRequestStatus,
  PurchaseOrderStatus,
} from '../api/types';

/**
 * Ce qu'on peut faire d'une demande de prix :
 * brouillon → envoyée (aux fournisseurs) → réponses saisies → commande → clôturée ; annulable tant qu'elle n'est pas close.
 * `canEdit` : droit d'écriture du rôle (le magasinier consulte seulement).
 */
export function priceRequestActions(
  request: Pick<PriceRequestDetail, 'status' | 'answeredCount'>,
  canEdit = true,
) {
  const { status } = request;
  return {
    edit: canEdit && status === 'DRAFT',
    send: canEdit && status === 'DRAFT',
    recordOffers: canEdit && status === 'SENT',
    close: canEdit && status === 'SENT',
    cancel: canEdit && (status === 'DRAFT' || status === 'SENT'),
    /** Le comparatif n'a de sens qu'avec au moins une réponse. */
    compare: (status === 'SENT' || status === 'CLOSED') && request.answeredCount > 0,
  };
}

const PRICE_REQUEST_STATUSES: readonly PriceRequestStatus[] = ['DRAFT', 'SENT', 'CLOSED', 'CANCELLED'];
const PURCHASE_ORDER_STATUSES: readonly PurchaseOrderStatus[] = [
  'DRAFT',
  'SENT',
  'PARTIALLY_RECEIVED',
  'RECEIVED',
  'CANCELLED',
];

/** Statut lu dans le journal (`details.to`, texte libre côté spec). */
export function isPriceRequestStatus(value: string): value is PriceRequestStatus {
  return PRICE_REQUEST_STATUSES.some((status) => status === value);
}

export function isPurchaseOrderStatus(value: string): value is PurchaseOrderStatus {
  return PURCHASE_ORDER_STATUSES.some((status) => status === value);
}

/**
 * Bon de commande fournisseur : brouillon modifiable, envoyé (puis reçu en une ou plusieurs fois).
 * L'annulation n'est proposée qu'avant toute réception.
 */
export function purchaseOrderActions(order: {
  status: PurchaseOrderStatus;
  goodsReceipts: readonly unknown[];
}) {
  const { status } = order;
  return {
    edit: status === 'DRAFT',
    send: status === 'DRAFT',
    receive: status === 'SENT' || status === 'PARTIALLY_RECEIVED',
    cancel: (status === 'DRAFT' || status === 'SENT') && order.goodsReceipts.length === 0,
  };
}

/** Réception en brouillon : modifiable, validable (entrée en stock) ou supprimable. */
export function receiptActions(status: GoodsReceiptStatus) {
  const draft = status === 'DRAFT';
  return { edit: draft, validate: draft, remove: draft };
}

export type ReceiptControl =
  { kind: 'complete' } | { kind: 'missing'; quantity: number } | { kind: 'surplus'; quantity: number };

/** Contrôle d'une ligne reçue : « Complet », « Manque 30 » ou surplus. */
export function receiptControl(expected: number, received: number): ReceiptControl {
  const difference = addQuantities(received, -expected);
  if (difference === 0) return { kind: 'complete' };
  return difference < 0
    ? { kind: 'missing', quantity: -difference }
    : { kind: 'surplus', quantity: difference };
}
