/**
 * Montant en toutes lettres (pied des devis et factures : « Arrêté le présent devis à la somme de… »).
 * Orthographe traditionnelle : « quatre-vingts » mais « quatre-vingt mille », « deux cents » mais « deux cent un »,
 * « mille » invariable, « millions » et « milliards » au pluriel, « vingt et un », « soixante et onze ».
 */

const UNITS = [
  'zéro',
  'un',
  'deux',
  'trois',
  'quatre',
  'cinq',
  'six',
  'sept',
  'huit',
  'neuf',
  'dix',
  'onze',
  'douze',
  'treize',
  'quatorze',
  'quinze',
  'seize',
  'dix-sept',
  'dix-huit',
  'dix-neuf',
] as const;

const TENS = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante'] as const;

const unit = (n: number): string => UNITS[n] ?? '';

/**
 * `terminal` : le groupe termine le nombre ou précède « million(s) » / « milliard(s) » (noms) ;
 * il est faux devant « mille » (adjectif) : « quatre-vingt mille », « deux cent mille ».
 */
function below100(n: number, terminal: boolean): string {
  if (n < 20) return unit(n);
  const tens = Math.floor(n / 10);
  const units = n % 10;
  if (tens === 7) return units === 1 ? 'soixante et onze' : `soixante-${unit(10 + units)}`;
  if (tens === 8)
    return units === 0 ? (terminal ? 'quatre-vingts' : 'quatre-vingt') : `quatre-vingt-${unit(units)}`;
  if (tens === 9) return `quatre-vingt-${unit(10 + units)}`;
  const word = TENS[tens] ?? '';
  if (units === 0) return word;
  return units === 1 ? `${word} et un` : `${word}-${unit(units)}`;
}

function below1000(n: number, terminal: boolean): string {
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  const restWords = rest === 0 ? '' : below100(rest, terminal);
  if (hundreds === 0) return restWords;
  const hundredWord =
    hundreds === 1 ? 'cent' : `${unit(hundreds)} ${rest === 0 && terminal ? 'cents' : 'cent'}`;
  return restWords ? `${hundredWord} ${restWords}` : hundredWord;
}

/** Entier positif ou nul en lettres (« mille huit cents »). */
export function numberToWords(value: number): string {
  const n = Math.trunc(Math.abs(value));
  if (n === 0) return 'zéro';

  const billions = Math.floor(n / 1_000_000_000);
  const millions = Math.floor((n % 1_000_000_000) / 1_000_000);
  const thousands = Math.floor((n % 1_000_000) / 1000);
  const rest = n % 1000;

  const parts: string[] = [];
  if (billions > 0) {
    parts.push(
      `${billions >= 1000 ? numberToWords(billions) : below1000(billions, true)} milliard${billions > 1 ? 's' : ''}`,
    );
  }
  if (millions > 0) parts.push(`${below1000(millions, true)} million${millions > 1 ? 's' : ''}`);
  if (thousands > 0) parts.push(thousands === 1 ? 'mille' : `${below1000(thousands, false)} mille`);
  if (rest > 0) parts.push(below1000(rest, true));
  return parts.join(' ');
}

/**
 * « Mille huit cents ariary » pour 1800 (MGA, 0 décimale). Seule la partie entière est écrite :
 * l'ariary n'a pas de sous-unité en usage (currencyDecimals = 0).
 */
export function amountInWords(minor: number, decimals: number, currencyWord = 'ariary'): string {
  const major = Math.trunc(minor / 10 ** decimals);
  const words = numberToWords(major);
  return `${words.charAt(0).toUpperCase()}${words.slice(1)} ${currencyWord}`;
}
