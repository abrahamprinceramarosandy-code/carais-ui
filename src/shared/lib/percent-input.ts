/** 0 à 100, 2 décimales au plus, virgule ou point : « 20 », « 12,5 », « 20.25 ». */
const PERCENT_PATTERN = /^\d{1,3}(?:[.,]\d{1,2})?$/;

/**
 * Pourcentage saisi (TVA, remise) → nombre ; null si vide ; undefined si la saisie est invalide.
 * Les taux décimaux sont acceptés (20,5 %).
 */
export function parsePercent(text: string): number | null | undefined {
  const cleaned = text.replace(/\s/g, '');
  if (cleaned === '') return null;
  if (!PERCENT_PATTERN.test(cleaned)) return undefined;
  const value = Number(cleaned.replace(',', '.'));
  return value <= 100 ? value : undefined;
}

/** Nombre → texte de saisie français (20.5 → « 20,5 »). */
export function percentToInput(value: number): string {
  return String(value).replace('.', ',');
}
