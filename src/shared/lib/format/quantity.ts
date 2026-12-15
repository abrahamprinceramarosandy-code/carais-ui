const NBSP = String.fromCharCode(0xa0);

const formatter = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 3 });

/**
 * Quantité de stock : jusqu'à 3 décimales (kg, litres), séparateur de milliers insécable.
 * formatQuantity(1250) → « 1 250 » ; formatQuantity(2.5) → « 2,5 » ; signe explicite si demandé.
 */
export function formatQuantity(value: number, { signed = false }: { signed?: boolean } = {}): string {
  const text = formatter.format(Math.abs(value)).replace(/\s/g, NBSP);
  if (value < 0) return `−${text}`;
  if (signed && value > 0) return `+${text}`;
  return text;
}

/** « 132 Pièce » : quantité et unité jamais séparées en fin de ligne. */
export function formatQuantityWithUnit(
  value: number,
  unit: string,
  options: { signed?: boolean } = {},
): string {
  return `${formatQuantity(value, options)}${NBSP}${unit}`;
}
