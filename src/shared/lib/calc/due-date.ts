import { addDaysIsoDate } from '../format/date';

export interface PaymentTermRule {
  /** Nombre de jours après la date de facture. */
  days: number;
  /** Échéance reportée au dernier jour du mois atteint (« 30 jours fin de mois »). */
  endOfMonth: boolean;
}

/**
 * Aperçu de l'échéance d'une facture (« AAAA-MM-JJ ») selon une condition de paiement.
 * L'échéance enregistrée reste celle renvoyée par l'API.
 */
export function dueDateFromTerm(issueDate: string, term: PaymentTermRule): string {
  const due = addDaysIsoDate(issueDate, term.days);
  if (!term.endOfMonth) return due;
  const [year, month] = due.split('-').map(Number);
  if (year === undefined || month === undefined) return due;
  // Jour 0 du mois suivant = dernier jour du mois (UTC : pas de décalage de fuseau)
  return new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
}
