import { describe, expect, it } from 'vitest';
import { dueDateFromTerm } from './due-date';

describe('dueDateFromTerm', () => {
  it('comptant : échéance le jour de la facture', () => {
    expect(dueDateFromTerm('2026-10-20', { days: 0, endOfMonth: false })).toBe('2026-10-20');
  });

  it('30 jours : date de facture + 30 jours (constaté sur l’API : 20/10 → 19/11)', () => {
    expect(dueDateFromTerm('2026-10-20', { days: 30, endOfMonth: false })).toBe('2026-11-19');
  });

  it('change de mois et d’année', () => {
    expect(dueDateFromTerm('2026-12-15', { days: 45, endOfMonth: false })).toBe('2027-01-29');
  });

  it('fin de mois : dernier jour du mois atteint', () => {
    expect(dueDateFromTerm('2026-10-20', { days: 30, endOfMonth: true })).toBe('2026-11-30');
    expect(dueDateFromTerm('2026-10-31', { days: 0, endOfMonth: true })).toBe('2026-10-31');
  });

  it('fin de mois en février (année bissextile ou non)', () => {
    expect(dueDateFromTerm('2027-01-20', { days: 15, endOfMonth: true })).toBe('2027-02-28');
    expect(dueDateFromTerm('2028-01-20', { days: 15, endOfMonth: true })).toBe('2028-02-29');
  });
});
