import { useTranslation } from 'react-i18next';
import type { ActivityEntry } from '@/shared/ui/ActivityTimeline';
import { activityNumbers, activityText, purchaseActivityKey } from '../lib/activity';

/**
 * Libellé d'une entrée du journal. `statusLabel` traduit le statut d'arrivée (« status_changed » → `details.to`),
 * propre à chaque document.
 */
export function usePurchaseActivity(statusLabel: (status: string) => string) {
  const { t } = useTranslation('purchases');
  return (entry: ActivityEntry): string => {
    const key = purchaseActivityKey(entry.action);
    switch (key) {
      case 'offerRecorded':
      case 'offerDeclined':
        return t(`activity.${key}`, { supplier: activityText(entry, 'supplier') });
      case 'ordered': {
        const numbers = activityNumbers(entry, 'purchaseOrders', ['number', 'purchaseOrder']);
        return t('activity.ordered', { count: numbers.length, numbers: numbers.join(', ') });
      }
      case 'received':
        return t('activity.received', {
          number: activityText(entry, 'number') || activityText(entry, 'purchaseOrder'),
        });
      case 'statusChanged': {
        const to = activityText(entry, 'to');
        return to ? t('activity.statusChanged', { status: statusLabel(to) }) : t('activity.other');
      }
      default:
        return t(`activity.${key}`);
    }
  };
}
