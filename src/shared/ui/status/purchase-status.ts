import type { components } from '@/shared/api/schema';
import type { StatusKey } from './status-map';

type Schemas = components['schemas'];

export const PRICE_REQUEST_BADGE: Record<Schemas['PriceRequestStatus'], StatusKey> = {
  DRAFT: 'priceRequestDraft',
  SENT: 'priceRequestSent',
  CLOSED: 'priceRequestClosed',
  CANCELLED: 'priceRequestCancelled',
};

export const OFFER_BADGE: Record<Schemas['PriceRequestSupplierStatus'], StatusKey> = {
  PENDING: 'offerPending',
  ANSWERED: 'offerAnswered',
  DECLINED: 'offerDeclined',
};

export const PURCHASE_ORDER_BADGE: Record<Schemas['PurchaseOrderStatus'], StatusKey> = {
  DRAFT: 'purchaseOrderDraft',
  SENT: 'purchaseOrderSent',
  PARTIALLY_RECEIVED: 'purchaseOrderPartiallyReceived',
  RECEIVED: 'purchaseOrderReceived',
  CANCELLED: 'purchaseOrderCancelled',
};

export const RECEIPT_BADGE: Record<Schemas['GoodsReceiptStatus'], StatusKey> = {
  DRAFT: 'receiptDraft',
  VALIDATED: 'receiptValidated',
};
