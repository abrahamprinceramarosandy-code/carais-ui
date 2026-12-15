import type { CollectionActionType, ReminderChannel } from '../api/types';

type ActionKey =
  'CALL' | 'NOTE' | 'PROMISE' | 'REMINDER' | 'REMINDER_WHATSAPP' | 'REMINDER_COPY' | 'REMINDER_EMAIL';

/** Libellé d'une action de recouvrement : une relance précise son canal (« Relance WhatsApp »). */
export function actionLabelKey(action: {
  type: CollectionActionType;
  channel?: ReminderChannel | 'EMAIL' | null;
}): `actionTypes.${ActionKey}` {
  if (action.type === 'REMINDER' && action.channel) return `actionTypes.REMINDER_${action.channel}`;
  return `actionTypes.${action.type}`;
}

// Remontée dans shared (historique du client) ; réexportée pour le recouvrement
export { PROMISE_BADGE } from '@/shared/ui/status/collection-status';
