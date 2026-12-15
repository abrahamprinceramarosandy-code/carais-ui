import type { components } from '@/shared/api/schema';

export type PaymentMethod = components['schemas']['PaymentMethod'];

/**
 * Les 7 moyens de paiement de l'API, dans l'ordre de la maquette 09 : espèces et mobile money d'abord,
 * « Autre » en dernier. Libellés : `common:paymentMethods.<MOYEN>`.
 */
export const PAYMENT_METHODS = [
  'CASH',
  'MVOLA',
  'ORANGE_MONEY',
  'AIRTEL_MONEY',
  'BANK_TRANSFER',
  'CHEQUE',
  'OTHER',
] as const satisfies readonly PaymentMethod[];

/**
 * Moyens proposés à l'encaissement : ceux que l'entreprise accepte (Paramètres > Factures), dans l'ordre habituel.
 * Liste inconnue (route refusée au rôle, chargement) ou vide : les 7 moyens, pour ne jamais bloquer un encaissement.
 */
export function offeredPaymentMethods(accepted: readonly PaymentMethod[] | undefined): PaymentMethod[] {
  const offered = PAYMENT_METHODS.filter((method) => accepted?.includes(method) ?? true);
  return offered.length > 0 ? offered : [...PAYMENT_METHODS];
}
