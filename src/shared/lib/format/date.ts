export const DEFAULT_TIMEZONE = 'Indian/Antananarivo';

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatter(timeZone: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = `${timeZone}|${JSON.stringify(options)}`;
  let cached = formatters.get(key);
  if (!cached) {
    cached = new Intl.DateTimeFormat('fr-FR', { timeZone, ...options });
    formatters.set(key, cached);
  }
  return cached;
}

function toDate(value: string | Date): Date {
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) throw new RangeError(`Date invalide : ${String(value)}`);
  return date;
}

/** « 17/10/2026 » dans le fuseau de l'entreprise. */
export function formatDate(value: string | Date, timeZone = DEFAULT_TIMEZONE): string {
  return formatter(timeZone, { day: '2-digit', month: '2-digit', year: 'numeric' }).format(toDate(value));
}

/** « 09:05 » (24 h) dans le fuseau de l'entreprise. */
export function formatTime(value: string | Date, timeZone = DEFAULT_TIMEZONE): string {
  return formatter(timeZone, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(toDate(value));
}

/** « 17/10/2026 09:05 ». */
export function formatDateTime(value: string | Date, timeZone = DEFAULT_TIMEZONE): string {
  return `${formatDate(value, timeZone)} ${formatTime(value, timeZone)}`;
}

/** « Mercredi 21 octobre » (en-tête de l'accueil) ; « AAAA-MM-JJ » lu comme une date calendaire. */
export function formatLongDate(isoDate: string): string {
  const text = formatter('UTC', { weekday: 'long', day: 'numeric', month: 'long' }).format(
    toDate(`${isoDate}T00:00:00Z`),
  );
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** « oct. 2026 » ou « octobre » : mois d'un point de graphique (date de début renvoyée par l'API, minuit UTC). */
export function formatMonth(value: string, style: 'short' | 'long' = 'short'): string {
  return formatter('UTC', { month: style }).format(toDate(value));
}

/** Date du jour « AAAA-MM-JJ » dans le fuseau de l'entreprise (valeur d'un champ date, paramètre d'API). */
export function todayIsoDate(timeZone = DEFAULT_TIMEZONE, now: Date = new Date()): string {
  const parts = formatter(timeZone, { year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

/** « 2026-10-19 » + 30 jours → « 2026-11-18 » (calcul en UTC : aucun effet d'heure d'été ni de fuseau). */
export function addDaysIsoDate(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/**
 * Date de document renvoyée par l'API (« 2026-10-19T00:00:00.000Z », minuit UTC) → « 2026-10-19 »
 * pour un champ date. Ce sont des dates calendaires : on ne les convertit pas de fuseau.
 */
export function apiDateToIso(value: string): string {
  return value.slice(0, 10);
}
