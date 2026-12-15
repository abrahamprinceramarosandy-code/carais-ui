import type { DocumentType } from '../api/types';

/** Ordre d'affichage : la chaîne des ventes, puis les achats, puis le stock. */
export const DOCUMENT_TYPE_ORDER = [
  'QUOTE',
  'SALES_ORDER',
  'DELIVERY_NOTE',
  'INVOICE',
  'PRICE_REQUEST',
  'PURCHASE_ORDER',
  'GOODS_RECEIPT',
  'INVENTORY',
] as const satisfies readonly DocumentType[];

/** Limites de l'API : 20 caractères, lettres, chiffres et - _ / . ; 1 à 10 chiffres. */
export const PREFIX_MAX_LENGTH = 20;
export const PREFIX_PATTERN = /^[A-Za-z0-9\-_/.]+$/;
export const PADDING_MIN = 1;
export const PADDING_MAX = 10;
/** Garde-fou de saisie (un numéro de document reste un entier JavaScript sûr). */
export const NEXT_NUMBER_MAX = 999_999_999;

/** « 232 », « 1 000 » → entier ≥ 1 ; null si la saisie n'est pas un nombre entier valable. */
export function parseNextNumber(text: string): number | null {
  // Espaces de milliers acceptés (\s couvre aussi les espaces insécables d'un numéro copié)
  const digits = text.replace(/\s/g, '');
  if (!/^\d+$/.test(digits)) return null;
  const value = Number(digits);
  return value >= 1 && value <= NEXT_NUMBER_MAX ? value : null;
}

/**
 * Aperçu du prochain numéro pendant la saisie (ex. « FAC- » + 4 chiffres → « FAC-0232 »). Numérotation annuelle :
 * l'année suit le préfixe (« F- », 2026 → « F-2026-0001 », format de l'API). Le numéro de référence reste celui
 * renvoyé par l'API (`preview`).
 */
export function previewDocumentNumber(
  prefix: string,
  nextNumber: number,
  padding: number,
  year: string | null = null,
): string {
  const digits = Math.min(Math.max(Math.trunc(padding), PADDING_MIN), PADDING_MAX);
  const counter = String(Math.max(Math.trunc(nextNumber), 0)).padStart(digits, '0');
  return year ? `${prefix}${year}-${counter}` : `${prefix}${counter}`;
}

export function sortSequences<T extends { type: DocumentType }>(sequences: readonly T[]): T[] {
  return [...sequences].sort(
    (a, b) => DOCUMENT_TYPE_ORDER.indexOf(a.type) - DOCUMENT_TYPE_ORDER.indexOf(b.type),
  );
}
