import type { Discount, DiscountKind } from './calc/document-totals';
import { formatMoneyInput, parseMoneyInput } from './money-input';
import { parsePercent, percentToInput } from './percent-input';

/** Type de remise choisi dans un formulaire ; '' = pas de remise. */
export type DiscountChoice = DiscountKind | '';

/**
 * Remise saisie (« 12,5 » en %, « 1 000 » en montant) → remise pour l'aperçu et l'API ;
 * null si aucune ; undefined si la saisie est invalide. Commune aux ventes et aux bons de commande.
 */
export function parseDiscount(
  type: DiscountChoice,
  text: string,
  decimals: number,
): Discount | null | undefined {
  if (type === '' || text.trim() === '') return null;
  if (type === 'PERCENT') {
    const value = parsePercent(text);
    return value === undefined ? undefined : value === null ? null : { type, value };
  }
  const parsed = parseMoneyInput(text, decimals);
  if (!parsed.ok) return undefined;
  return parsed.value === null ? null : { type, value: parsed.value };
}

/** Remise enregistrée → texte du champ (« 12,5 » ou « 1 000 »). */
export function discountToInput(
  type: DiscountKind | null | undefined,
  value: number | null | undefined,
  decimals: number,
): string {
  if (!type || value == null) return '';
  return type === 'PERCENT' ? percentToInput(value) : formatMoneyInput(value, decimals);
}
