import { describe, expect, it } from 'vitest';
import { formatPhone, formatPhoneNational, phoneHref, whatsappHref } from './phone';

const s = (text: string) => text.replaceAll(' ', String.fromCharCode(0xa0));

describe('formatPhone', () => {
  it('formate un numéro malgache international', () => {
    expect(formatPhone('+261331234567')).toBe(s('+261 33 12 345 67'));
    expect(formatPhone('+261 34 12 345 67')).toBe(s('+261 34 12 345 67'));
  });

  it('accepte un séparateur simple pour pré-remplir un champ', () => {
    expect(formatPhone('+261331234567', ' ')).toBe('+261 33 12 345 67');
  });

  it('formate un numéro malgache national', () => {
    expect(formatPhone('0341234567')).toBe(s('034 12 345 67'));
  });

  it('laisse les autres numéros tels quels', () => {
    expect(formatPhone('+33 6 12 34 56 78')).toBe('+33 6 12 34 56 78');
    expect(formatPhone(' 12345 ')).toBe('12345');
  });
});

describe('phoneHref', () => {
  it('construit un lien tel: sans espaces', () => {
    expect(phoneHref('+261 33 12 345 67')).toBe('tel:+261331234567');
  });
});

describe('whatsappHref', () => {
  it('construit un lien wa.me sans le +', () => {
    expect(whatsappHref('+261331234567')).toBe('https://wa.me/261331234567');
    expect(whatsappHref('+261331234567', 'Bonjour, 200 sacs ?')).toBe(
      'https://wa.me/261331234567?text=Bonjour%2C%20200%20sacs%20%3F',
    );
  });

  it('refuse un numéro sans indicatif', () => {
    expect(whatsappHref('0341234567')).toBeNull();
  });
});

describe('formatPhoneNational', () => {
  it('numéro malgache au format national, sans « + » en tête', () => {
    expect(formatPhoneNational('+261331234567')).toBe('033 12 345 67');
  });

  it('autre numéro : comme formatPhone, espaces ordinaires', () => {
    expect(formatPhoneNational('+33612345678')).toBe('+33612345678');
  });
});
