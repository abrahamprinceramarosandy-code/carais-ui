import type { ActivityEntry } from '@/shared/ui/ActivityTimeline';

/** Libellés du journal (`activity[]`) des documents d'achat : clés i18n `activity.*` de purchases.json. */
export type PurchaseActivityKey =
  | 'created'
  | 'updated'
  | 'sent'
  | 'closed'
  | 'cancelled'
  | 'validated'
  | 'offerRecorded'
  | 'offerDeclined'
  | 'ordered'
  | 'received'
  | 'statusChanged'
  | 'other';

// Noms d'action de l'API (non énumérés dans la spec) : on accepte « offer_recorded » comme « offerRecorded ».
const ACTIONS: Record<string, PurchaseActivityKey> = {
  created: 'created',
  updated: 'updated',
  sent: 'sent',
  closed: 'closed',
  cancelled: 'cancelled',
  validated: 'validated',
  offerrecorded: 'offerRecorded',
  offerdeclined: 'offerDeclined',
  declined: 'offerDeclined',
  ordered: 'ordered',
  purchaseordercreated: 'ordered',
  orderscreated: 'ordered',
  received: 'received',
  goodsreceiptvalidated: 'received',
  statuschanged: 'statusChanged',
};

export function purchaseActivityKey(action: string): PurchaseActivityKey {
  return ACTIONS[action.replace(/[_\s-]/g, '').toLowerCase()] ?? 'other';
}

/** Texte d'un détail du journal (« supplier », « number », « to »…), ou '' s'il manque. */
export function activityText(entry: ActivityEntry, key: string): string {
  const value = entry.details?.[key];
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && value !== null && 'name' in value && typeof value.name === 'string') {
    return value.name;
  }
  if (typeof value === 'object' && value !== null && 'number' in value && typeof value.number === 'string') {
    return value.number;
  }
  return '';
}

/** Numéros des documents créés d'un coup (« purchaseOrders » : ['BC-0001', 'BC-0002']), sinon le détail seul. */
export function activityNumbers(
  entry: ActivityEntry,
  listKey: string,
  fallbackKeys: readonly string[],
): string[] {
  const list = entry.details?.[listKey];
  if (Array.isArray(list)) return list.filter((value): value is string => typeof value === 'string');
  const single = fallbackKeys.map((key) => activityText(entry, key)).find((text) => text !== '');
  return single ? [single] : [];
}
