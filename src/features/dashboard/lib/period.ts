import { addDaysIsoDate } from '@/shared/lib/format/date';
import { readIsoDate } from '@/shared/lib/url-list';

/** Périodes du cahier (§6.8) ; « perso » = dates choisies (?du=&au=). */
export const PERIODS = ['day', 'week', 'month', 'previousMonth', 'year', 'custom'] as const;
export type Period = (typeof PERIODS)[number];

export interface DateRange {
  /** « AAAA-MM-JJ », bornes comprises. */
  from: string;
  to: string;
}

export interface PeriodState {
  period: Period;
  /** Période personnalisée seulement. */
  from: string;
  to: string;
}

export const DEFAULT_PERIOD_STATE: PeriodState = { period: 'month', from: '', to: '' };

// ?periode=jour|semaine|mois|mois-precedent|annee|perso&du=&au= (défaut : ce mois, comme l'API)
const PERIOD_TO_URL: Record<Period, string> = {
  day: 'jour',
  week: 'semaine',
  month: 'mois',
  previousMonth: 'mois-precedent',
  year: 'annee',
  custom: 'perso',
};

export function parsePeriodParams(params: URLSearchParams): PeriodState {
  const period = PERIODS.find((value) => PERIOD_TO_URL[value] === params.get('periode')) ?? 'month';
  if (period !== 'custom') return { period, from: '', to: '' };
  return { period, from: readIsoDate(params.get('du')), to: readIsoDate(params.get('au')) };
}

export function serializePeriodParams(state: PeriodState): URLSearchParams {
  const params = new URLSearchParams();
  if (state.period !== DEFAULT_PERIOD_STATE.period) params.set('periode', PERIOD_TO_URL[state.period]);
  if (state.period === 'custom') {
    if (state.from) params.set('du', state.from);
    if (state.to) params.set('au', state.to);
  }
  return params;
}

const firstOfMonth = (iso: string) => `${iso.slice(0, 7)}-01`;

/** Premier jour du mois décalé de `months` (négatif = mois précédents). */
export function shiftMonth(iso: string, months: number): string {
  const year = Number(iso.slice(0, 4));
  const month = Number(iso.slice(5, 7)) - 1 + months;
  const shiftedYear = year + Math.floor(month / 12);
  const shiftedMonth = ((month % 12) + 12) % 12;
  return `${String(shiftedYear)}-${String(shiftedMonth + 1).padStart(2, '0')}-01`;
}

/**
 * Dates envoyées à l'API pour la période choisie, à partir du jour de l'entreprise (`today`, fuseau
 * Indian/Antananarivo). La semaine commence le lundi. Période personnalisée incomplète ou inversée : ce mois.
 */
export function periodRange(state: PeriodState, today: string): DateRange {
  switch (state.period) {
    case 'day':
      return { from: today, to: today };
    case 'week': {
      const weekday = new Date(`${today}T00:00:00Z`).getUTCDay(); // 0 = dimanche
      return { from: addDaysIsoDate(today, -((weekday + 6) % 7)), to: today };
    }
    case 'previousMonth': {
      const from = shiftMonth(today, -1);
      return { from, to: addDaysIsoDate(firstOfMonth(today), -1) };
    }
    case 'year':
      return { from: `${today.slice(0, 4)}-01-01`, to: today };
    case 'custom':
      if (state.from && state.to && state.from <= state.to) return { from: state.from, to: state.to };
      return { from: firstOfMonth(today), to: today };
    case 'month':
      return { from: firstOfMonth(today), to: today };
  }
}

/**
 * Graphique du cahier (§6.8) : chiffre d'affaires mensuel sur 12 mois, comparé à l'année précédente. On demande
 * 24 mois à l'API (granularité mois) : les 12 premiers servent de comparaison.
 */
export function chartRange(today: string): DateRange {
  return { from: shiftMonth(today, -23), to: today };
}
