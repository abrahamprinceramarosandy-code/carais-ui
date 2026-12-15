import type { components } from '@/shared/api/schema';
import type { StatusKey } from './status-map';

type PromiseStatus = components['schemas']['PromiseStatus'];

/** Badge d'une promesse de paiement (recouvrement, historique du client). */
export const PROMISE_BADGE: Record<PromiseStatus, StatusKey> = {
  PENDING: 'promisePending',
  KEPT: 'promiseKept',
  BROKEN: 'promiseBroken',
  CANCELLED: 'promiseCancelled',
};
