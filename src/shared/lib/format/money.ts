const NBSP = String.fromCharCode(0xa0);

const CURRENCY_SUFFIXES: Readonly<Record<string, string>> = { MGA: 'Ar', EUR: '€', USD: '$' };

/** Suffixe affiché après un montant : « Ar » pour MGA, sinon le code ISO de la devise. */
export function currencySuffix(currency: string): string {
  return CURRENCY_SUFFIXES[currency] ?? currency;
}

const integerFormatter = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0, useGrouping: true });

/**
 * Formate un montant entier exprimé dans la plus petite unité de la devise.
 * Partie entière par troncature, centimes par différence entière : jamais de toFixed.
 * formatMoney(1250000, 0) → « 1 250 000 Ar » ; formatMoney(123456, 2, '€') → « 1 234,56 € »
 */
export function formatMoney(minor: number, decimals: number, suffix = 'Ar'): string {
  return `${formatAmount(minor, decimals)}${NBSP}${suffix}`;
}

/**
 * Montant sans la devise, pour l'afficher à part en plus petit (cartes d'indicateurs : « 18 400 000 » + « Ar »).
 * formatAmount(1250000, 0) → « 1 250 000 »
 */
export function formatAmount(minor: number, decimals: number): string {
  if (!Number.isSafeInteger(minor)) throw new RangeError(`Montant non entier : ${minor}`);
  if (!Number.isInteger(decimals) || decimals < 0) throw new RangeError(`Décimales invalides : ${decimals}`);

  const factor = 10 ** decimals;
  const absolute = Math.abs(minor);
  const units = Math.trunc(absolute / factor);
  const cents = absolute - units * factor;

  const grouped = integerFormatter.format(units).replace(/\s/g, NBSP); // fr-FR groupe avec U+202F : on homogénéise en U+00A0
  const fraction = decimals > 0 ? `,${String(cents).padStart(decimals, '0')}` : '';
  const sign = minor < 0 ? '-' : '';

  return `${sign}${grouped}${fraction}`;
}

const compactFormatter = new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 });

/**
 * Montant abrégé pour un axe de graphique ou une carte étroite (« 18,4 M Ar ») ; jamais pour un montant
 * à lire au franc près. formatMoneyCompact(18400000, 0) → « 18,4 M Ar » ; formatMoneyCompact(350000, 0) → « 350 k Ar »
 */
export function formatMoneyCompact(minor: number, decimals: number, suffix = 'Ar'): string {
  if (!Number.isSafeInteger(minor)) throw new RangeError(`Montant non entier : ${minor}`);
  const units = Math.trunc(minor / 10 ** decimals);
  return `${compactFormatter.format(units).replace(/\s/g, NBSP)}${NBSP}${suffix}`;
}
