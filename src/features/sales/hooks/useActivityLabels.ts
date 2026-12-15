import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useMoney } from '@/shared/hooks/useMoney';
import type { DocumentActivity, QuoteStatus, SalesOrderStatus } from '../api/types';
import { activityAmount, activityDetail } from '../lib/activity';
import { ORDER_BADGE, quoteBadge } from '../lib/quote-status';

/**
 * Journal d'un bon de livraison. Les noms d'action ne sont pas décrits par la spec : les verbes
 * courants sont traduits, une action inconnue reste « Action enregistrée ».
 */
export function useDeliveryActivityLabel() {
  const { t } = useTranslation('sales');
  return useCallback(
    (entry: DocumentActivity): string => {
      switch (entry.action) {
        case 'created': {
          // BL créé par la validation d'une facture directe (détail `invoice`)
          const invoice = activityDetail(entry, 'invoice');
          return invoice
            ? t('deliveries.activity.createdFromInvoice', { number: invoice })
            : t('deliveries.activity.created');
        }
        case 'updated':
          return t('deliveries.activity.updated');
        case 'validated':
        case 'delivered':
          return t('deliveries.activity.validated');
        case 'cancelled':
          return t('deliveries.activity.cancelled');
        default:
          return activityDetail(entry, 'to') === 'DELIVERED'
            ? t('deliveries.activity.validated')
            : t('detail.activity.other');
      }
    },
    [t],
  );
}

export function useInvoiceActivityLabel() {
  const { t } = useTranslation('sales');
  const money = useMoney();
  return useCallback(
    (entry: DocumentActivity): string => {
      const amount = activityAmount(entry, 'amount');
      switch (entry.action) {
        case 'created': {
          const order = activityDetail(entry, 'salesOrder');
          return order
            ? t('invoices.activity.createdFromOrder', { number: order })
            : t('invoices.activity.created');
        }
        case 'updated':
          return t('invoices.activity.updated');
        case 'validated':
          return t('invoices.activity.validated', { number: activityDetail(entry, 'number') ?? '' });
        case 'cancelled':
          return t('invoices.activity.cancelled');
        case 'payment_added':
        case 'payment_recorded':
        case 'payment':
          return t('invoices.activity.paymentRecorded', { amount: money.format(amount) });
        case 'reminder_sent':
          return activityDetail(entry, 'channel') === 'COPY'
            ? t('invoices.activity.reminderCopied')
            : t('invoices.activity.reminderSent');
        case 'payment_cancelled':
          return t('invoices.activity.paymentCancelled', { amount: money.format(amount) });
        case 'paid':
          return t('invoices.activity.paid');
        default:
          return t('detail.activity.other');
      }
    },
    [t, money],
  );
}

const QUOTE_STATUSES = ['DRAFT', 'SENT', 'ACCEPTED', 'REFUSED', 'EXPIRED', 'CONVERTED', 'CANCELLED'] as const;
const ORDER_STATUSES = ['CONFIRMED', 'PARTIALLY_DELIVERED', 'DELIVERED', 'CANCELLED'] as const;

const isQuoteStatus = (value: string | null): value is QuoteStatus =>
  QUOTE_STATUSES.some((status) => status === value);
const isOrderStatus = (value: string | null): value is SalesOrderStatus =>
  ORDER_STATUSES.some((status) => status === value);

/** Journal d'un devis. Action inconnue : libellé tiré du nouveau statut. */
export function useQuoteActivityLabel() {
  const { t } = useTranslation('sales');
  const { t: tc } = useTranslation();
  return useCallback(
    (entry: DocumentActivity): string => {
      switch (entry.action) {
        case 'created':
          return t('detail.activity.created');
        case 'updated':
          return t('detail.activity.updated');
        case 'cancelled':
          return t('detail.activity.cancelled');
        case 'converted':
          return t('detail.activity.converted', { number: activityDetail(entry, 'salesOrder') ?? '' });
        default: {
          const to = activityDetail(entry, 'to');
          return isQuoteStatus(to)
            ? t('detail.activity.statusChanged', {
                status: tc(`statuses.${quoteBadge({ status: to, isExpired: false })}`),
              })
            : t('detail.activity.other');
        }
      }
    },
    [t, tc],
  );
}

/** Journal d'une commande. Action inconnue : libellé tiré du nouveau statut. */
export function useOrderActivityLabel() {
  const { t } = useTranslation('sales');
  const { t: tc } = useTranslation();
  return useCallback(
    (entry: DocumentActivity): string => {
      switch (entry.action) {
        case 'created': {
          const quote = activityDetail(entry, 'quote');
          return quote
            ? t('order.activity.createdFromQuote', { number: quote })
            : t('order.activity.created');
        }
        case 'updated':
          return t('order.activity.updated');
        case 'cancelled':
          return t('order.activity.cancelled');
        case 'delivered': {
          const status = activityDetail(entry, 'status');
          return t('order.activity.delivered', {
            number: activityDetail(entry, 'deliveryNote') ?? '',
            status: isOrderStatus(status) ? tc(`statuses.${ORDER_BADGE[status]}`) : '',
          });
        }
        default: {
          const to = activityDetail(entry, 'to');
          return isOrderStatus(to)
            ? t('detail.activity.statusChanged', { status: tc(`statuses.${ORDER_BADGE[to]}`) })
            : t('detail.activity.other');
        }
      }
    },
    [t, tc],
  );
}
