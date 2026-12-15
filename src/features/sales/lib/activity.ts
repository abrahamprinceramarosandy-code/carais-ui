import type { DocumentActivity } from '../api/types';

/** Valeur texte d'un détail du journal (« to », « reason », « salesOrder », « quote »…). */
export function activityDetail(activity: DocumentActivity, key: string): string | null {
  const value: unknown = activity.details?.[key];
  return typeof value === 'string' ? value : null;
}

/** Montant d'un détail du journal (« amount », « total »), en plus petite unité ; null s'il manque. */
export function activityAmount(activity: DocumentActivity, key: string): number | null {
  const value: unknown = activity.details?.[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}
