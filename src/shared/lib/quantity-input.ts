import type { TFunction } from 'i18next';

export const QUANTITY_DECIMALS = 3;

/** `decimals` : nombre à virgule pour une unité qui ne se fractionne pas (unit.allowDecimals = false). */
export type ParsedQuantity =
  { ok: true; value: number | null } | { ok: false; reason: 'format' | 'decimals' };

/**
 * Saisie d'une quantité de stock : positive, virgule ou point, 3 décimales au plus (kg, litres).
 * « 12 » → 12 ; « 2,5 » → 2.5 ; vide → null ; « -3 », « 1,2345 », « abc » → invalide.
 * Unité entière (`allowDecimals` false : pièce, carton) : « 2,5 » est refusé, comme le fait l'API ; « 2,0 » vaut 2.
 */
export function parseQuantityInput(text: string, allowDecimals = true): ParsedQuantity {
  const cleaned = text.replace(/\s/g, '').replace(',', '.');
  if (cleaned === '') return { ok: true, value: null };
  const match = /^(\d+)(?:\.(\d*))?$/.exec(cleaned);
  if (!match) return { ok: false, reason: 'format' };
  const fraction = match[2] ?? '';
  if (fraction.length > QUANTITY_DECIMALS) return { ok: false, reason: 'format' };
  const value = Number(cleaned);
  if (!Number.isFinite(value)) return { ok: false, reason: 'format' };
  if (!allowDecimals && !Number.isInteger(value)) return { ok: false, reason: 'decimals' };
  return { ok: true, value };
}

/**
 * Règle d'unité d'un formulaire : retrouve l'unité d'une ligne (par produit ou par nom d'unité) ; `allowDecimals`
 * false = quantité entière seulement (l'API refuse une décimale en 422). Ligne sans unité connue : virgule permise.
 */
export interface QuantityUnitRule {
  /** Traduction de l'espace « common » (message partagé des quantités entières). */
  tc: TFunction;
  unitOf: (key: string) => { name: string; allowDecimals: boolean } | undefined;
}

/** Message d'une saisie refusée : celui de l'API pour une virgule sur une unité entière, sinon `fallback`. */
export function quantityErrorMessage(
  parsed: { ok: false; reason: 'format' | 'decimals' },
  unit: { name: string } | undefined,
  rule: QuantityUnitRule | undefined,
  fallback: string,
): string {
  return parsed.reason === 'decimals' && unit && rule
    ? rule.tc('quantity.integerOnly', { unit: unit.name })
    : fallback;
}

/**
 * Message à afficher si `text` porte une virgule alors que l'unité `unitName` est entière (règle de l'API), sinon null.
 * Les autres erreurs de saisie restent au schéma qui l'appelle.
 */
export function integerUnitError(
  text: string,
  unitKey: string,
  rule: QuantityUnitRule | undefined,
): string | null {
  const unit = rule?.unitOf(unitKey);
  if (!rule || !unit || unit.allowDecimals) return null;
  const parsed = parseQuantityInput(text, false);
  return !parsed.ok && parsed.reason === 'decimals'
    ? rule.tc('quantity.integerOnly', { unit: unit.name })
    : null;
}

/** Clavier mobile du champ : chiffres seuls pour une unité entière, avec la virgule sinon. */
export function quantityInputMode(allowDecimals: boolean): 'numeric' | 'decimal' {
  return allowDecimals ? 'decimal' : 'numeric';
}

/** Additionne deux quantités sans erreur d'arrondi flottant (aperçu du stock après ajustement). */
export function addQuantities(a: number, b: number): number {
  const factor = 10 ** QUANTITY_DECIMALS;
  return Math.round(a * factor + b * factor) / factor;
}
