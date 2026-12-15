import { describe, expect, it } from 'vitest';
import { emptyToNull, isEmailOrEmpty, isPlausiblePhone } from './validation';

describe('isPlausiblePhone', () => {
  it('accepte les formats malgaches courants', () => {
    expect(isPlausiblePhone('034 12 345 67')).toBe(true);
    expect(isPlausiblePhone('+261 34 12 345 67')).toBe(true);
    expect(isPlausiblePhone('0341234567')).toBe(true);
  });

  it('refuse un numéro trop court ou avec des lettres', () => {
    expect(isPlausiblePhone('12')).toBe(false);
    expect(isPlausiblePhone('034 12 ABC 67')).toBe(false);
  });
});

describe('isEmailOrEmpty', () => {
  it('accepte un champ vide ou une adresse valide', () => {
    expect(isEmailOrEmpty('')).toBe(true);
    expect(isEmailOrEmpty('contact@epicerie-soa.mg')).toBe(true);
  });

  it('refuse une adresse incomplète', () => {
    expect(isEmailOrEmpty('contact@')).toBe(false);
  });
});

describe('emptyToNull', () => {
  it('envoie null pour une saisie vide, la valeur sinon', () => {
    expect(emptyToNull('')).toBeNull();
    expect(emptyToNull('SARL')).toBe('SARL');
  });
});
