/**
 * Saisie d'un montant (MoneyInput) : conversion texte ↔ entier en plus petite unité,
 * uniquement par manipulation de chaînes et d'entiers (jamais de flottant).
 */
const NBSP = String.fromCharCode(0xa0);

export type ParsedMoney = { ok: true; value: number | null } | { ok: false };

/**
 * « 1 250 000 » → 1250000 (0 décimale) ; « 12,5 » → 1250 (2 décimales). Vide → null.
 * Refuse lettres, signe négatif (sauf si autorisé) et décimales en trop.
 */
export function parseMoneyInput(text: string, decimals: number, allowNegative = false): ParsedMoney {
  const cleaned = text.replace(/\s/g, ''); // \s couvre aussi les espaces insécables
  if (cleaned === '') return { ok: true, value: null };

  const match = /^(-?)(\d*)(?:[.,](\d*))?$/.exec(cleaned);
  if (!match) return { ok: false };
  const [, sign = '', units = '', fraction = ''] = match;
  if (sign && !allowNegative) return { ok: false };
  if (fraction.length > decimals) return { ok: false };
  if (units === '' && fraction === '') return { ok: false };

  const digits = `${units}${fraction.padEnd(decimals, '0')}`.replace(/^0+(?=\d)/, '');
  const value = Number(digits);
  if (!Number.isSafeInteger(value)) return { ok: false };
  return { ok: true, value: sign && value !== 0 ? -value : value };
}

/**
 * Mise en forme pendant la frappe (saisie déjà validée par parseMoneyInput) : groupe les milliers,
 * garde la partie décimale telle que tapée (« 1250, » → « 1 250, »).
 */
export function formatTypingMoney(text: string): string {
  const cleaned = text.replace(/\s/g, '').replace('.', ',');
  const [head = '', fraction] = cleaned.split(',');
  const sign = head.startsWith('-') ? '-' : '';
  const units = head.replace('-', '').replace(/^0+(?=\d)/, '');
  const grouped = units.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  return `${sign}${grouped}${fraction === undefined ? '' : `,${fraction}`}`;
}

/** 1250000 → « 1 250 000 » (sans suffixe, espaces insécables) ; null → « ». */
export function formatMoneyInput(minor: number | null, decimals: number): string {
  if (minor === null) return '';
  const negative = minor < 0;
  const text = String(Math.abs(minor)).padStart(decimals + 1, '0');
  const units = decimals > 0 ? text.slice(0, -decimals) : text;
  const fraction = decimals > 0 ? `,${text.slice(-decimals)}` : '';
  const grouped = units.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  return `${negative ? '-' : ''}${grouped}${fraction}`;
}
