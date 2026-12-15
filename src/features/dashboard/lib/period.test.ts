import { describe, expect, it } from 'vitest';
import {
  chartRange,
  DEFAULT_PERIOD_STATE,
  parsePeriodParams,
  periodRange,
  serializePeriodParams,
  shiftMonth,
} from './period';

// Mercredi 21 octobre 2026
const today = '2026-10-21';
const range = (period: Parameters<typeof periodRange>[0]['period'], from = '', to = '') =>
  periodRange({ period, from, to }, today);

describe('périodes du dashboard (cahier §6.8)', () => {
  it('aujourd’hui, cette semaine (depuis lundi), ce mois, cette année', () => {
    expect(range('day')).toEqual({ from: today, to: today });
    expect(range('week')).toEqual({ from: '2026-10-19', to: today });
    expect(range('month')).toEqual({ from: '2026-10-01', to: today });
    expect(range('year')).toEqual({ from: '2026-01-01', to: today });
  });

  it('la semaine commence le lundi, même un dimanche', () => {
    expect(periodRange({ period: 'week', from: '', to: '' }, '2026-10-25')).toEqual({
      from: '2026-10-19',
      to: '2026-10-25',
    });
    expect(periodRange({ period: 'week', from: '', to: '' }, '2026-10-19').from).toBe('2026-10-19');
  });

  it('mois précédent : du 1er au dernier jour, y compris en janvier et après un mois de février', () => {
    expect(range('previousMonth')).toEqual({ from: '2026-09-01', to: '2026-09-30' });
    expect(periodRange({ period: 'previousMonth', from: '', to: '' }, '2026-01-15')).toEqual({
      from: '2025-12-01',
      to: '2025-12-31',
    });
    expect(periodRange({ period: 'previousMonth', from: '', to: '' }, '2028-03-02')).toEqual({
      from: '2028-02-01',
      to: '2028-02-29',
    });
  });

  it('période personnalisée ; incomplète ou inversée : ce mois', () => {
    expect(range('custom', '2026-07-01', '2026-09-15')).toEqual({ from: '2026-07-01', to: '2026-09-15' });
    expect(range('custom', '2026-07-01', '')).toEqual({ from: '2026-10-01', to: today });
    expect(range('custom', '2026-09-15', '2026-07-01')).toEqual({ from: '2026-10-01', to: today });
  });

  it('graphique : 24 mois (12 + l’année précédente pour comparer)', () => {
    expect(chartRange(today)).toEqual({ from: '2024-11-01', to: today });
    expect(shiftMonth('2026-01-31', -1)).toBe('2025-12-01');
    expect(shiftMonth('2026-12-05', 1)).toBe('2027-01-01');
  });

  it('URL en français, sans la valeur par défaut', () => {
    expect(parsePeriodParams(new URLSearchParams())).toEqual(DEFAULT_PERIOD_STATE);
    expect(serializePeriodParams(DEFAULT_PERIOD_STATE).toString()).toBe('');
    const custom = parsePeriodParams(new URLSearchParams('periode=perso&du=2026-07-01&au=2026-09-15'));
    expect(custom).toEqual({ period: 'custom', from: '2026-07-01', to: '2026-09-15' });
    expect(serializePeriodParams(custom).toString()).toBe('periode=perso&du=2026-07-01&au=2026-09-15');
    // Dates ignorées hors période personnalisée ; valeur inconnue → ce mois
    expect(parsePeriodParams(new URLSearchParams('periode=annee&du=2026-07-01'))).toEqual({
      period: 'year',
      from: '',
      to: '',
    });
    expect(parsePeriodParams(new URLSearchParams('periode=trimestre')).period).toBe('month');
  });
});
