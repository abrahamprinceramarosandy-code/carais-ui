import { describe, expect, it } from 'vitest';
import {
  addDaysIsoDate,
  apiDateToIso,
  formatDate,
  formatDateTime,
  formatLongDate,
  formatMonth,
  formatTime,
  todayIsoDate,
} from './date';

describe('formatDate', () => {
  it('affiche jj/mm/aaaa dans le fuseau Indian/Antananarivo (UTC+3)', () => {
    expect(formatDate('2026-10-17T08:00:00Z')).toBe('17/10/2026');
  });

  it('bascule au jour suivant quand il est déjà minuit à Antananarivo', () => {
    expect(formatDate('2026-10-17T21:30:00Z')).toBe('18/10/2026');
  });

  it('accepte un objet Date', () => {
    expect(formatDate(new Date('2026-01-05T10:00:00Z'))).toBe('05/01/2026');
  });

  it('refuse une date invalide', () => {
    expect(() => formatDate('pas une date')).toThrow(RangeError);
  });
});

describe('formatTime', () => {
  it('affiche HH:mm sur 24 h avec le décalage UTC+3', () => {
    expect(formatTime('2026-10-17T06:05:00Z')).toBe('09:05');
    expect(formatTime('2026-10-17T21:00:00Z')).toBe('00:00');
    expect(formatTime('2026-10-17T12:45:00Z')).toBe('15:45');
  });
});

describe('formatDateTime', () => {
  it('combine date et heure', () => {
    expect(formatDateTime('2026-10-17T06:05:00Z')).toBe('17/10/2026 09:05');
  });
});

describe('dates ISO des documents', () => {
  it('donne la date du jour dans le fuseau de Madagascar (UTC+3)', () => {
    // 22 h 30 UTC le 18 = 1 h 30 le 19 à Antananarivo
    expect(todayIsoDate('Indian/Antananarivo', new Date('2026-10-18T22:30:00Z'))).toBe('2026-10-19');
    expect(todayIsoDate('Indian/Antananarivo', new Date('2026-10-18T20:00:00Z'))).toBe('2026-10-18');
  });

  it('ajoute des jours en changeant de mois et d’année', () => {
    expect(addDaysIsoDate('2026-10-19', 30)).toBe('2026-11-18');
    expect(addDaysIsoDate('2026-12-15', 30)).toBe('2027-01-14');
    expect(addDaysIsoDate('2028-02-28', 1)).toBe('2028-02-29');
  });

  it('lit une date de document de l’API sans décalage de fuseau', () => {
    expect(apiDateToIso('2026-10-19T00:00:00.000Z')).toBe('2026-10-19');
  });
});

describe('formatLongDate et formatMonth', () => {
  it('jour de la semaine et mois en toutes lettres, majuscule initiale', () => {
    expect(formatLongDate('2026-10-21')).toBe('Mercredi 21 octobre');
    expect(formatLongDate('2026-10-03')).toBe('Samedi 3 octobre');
  });

  it('mois d’un point de graphique (minuit UTC, sans décalage de fuseau)', () => {
    expect(formatMonth('2026-10-01T00:00:00.000Z')).toBe('oct.');
    expect(formatMonth('2026-07-01T00:00:00.000Z', 'long')).toBe('juillet');
  });
});
