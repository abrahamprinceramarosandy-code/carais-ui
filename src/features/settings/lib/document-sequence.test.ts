import { describe, expect, it } from 'vitest';
import { parseNextNumber, PREFIX_PATTERN, previewDocumentNumber, sortSequences } from './document-sequence';

describe('previewDocumentNumber', () => {
  it('complète le numéro avec des zéros', () => {
    expect(previewDocumentNumber('F-', 1, 4)).toBe('F-0001');
    expect(previewDocumentNumber('FAC-2026-', 232, 4)).toBe('FAC-2026-0232');
  });

  it('ne tronque pas un numéro plus long que le nombre de chiffres', () => {
    expect(previewDocumentNumber('D-', 12345, 3)).toBe('D-12345');
  });

  it('borne le nombre de chiffres entre 1 et 10', () => {
    expect(previewDocumentNumber('BL-', 7, 0)).toBe('BL-7');
    expect(previewDocumentNumber('BL-', 7, 14)).toBe('BL-0000000007');
  });

  it('ignore une saisie décimale', () => {
    expect(previewDocumentNumber('C-', 3, 4.7)).toBe('C-0003');
  });

  it('place l’année après le préfixe en numérotation annuelle (format de l’API)', () => {
    expect(previewDocumentNumber('F-', 1, 4, '2026')).toBe('F-2026-0001');
    expect(previewDocumentNumber('INV-', 12, 3, '2027')).toBe('INV-2027-012');
    expect(previewDocumentNumber('F-', 1, 4, null)).toBe('F-0001');
  });
});

describe('PREFIX_PATTERN', () => {
  it('accepte lettres, chiffres et - _ / .', () => {
    expect(PREFIX_PATTERN.test('FAC-2026/A_1.')).toBe(true);
  });

  it('refuse les espaces et les accents', () => {
    expect(PREFIX_PATTERN.test('FAC 2026')).toBe(false);
    expect(PREFIX_PATTERN.test('DÉV-')).toBe(false);
  });
});

describe('sortSequences', () => {
  it('range les documents dans l’ordre de la chaîne de vente', () => {
    const sorted = sortSequences([
      { type: 'INVENTORY' },
      { type: 'INVOICE' },
      { type: 'QUOTE' },
      { type: 'PURCHASE_ORDER' },
    ] as const);
    expect(sorted.map((s) => s.type)).toEqual(['QUOTE', 'INVOICE', 'PURCHASE_ORDER', 'INVENTORY']);
  });
});

describe('parseNextNumber', () => {
  it('lit un entier positif, espaces de milliers compris', () => {
    expect(parseNextNumber('232')).toBe(232);
    expect(parseNextNumber('1 000')).toBe(1000);
    expect(parseNextNumber('1 000')).toBe(1000);
  });

  it('refuse le vide, zéro, les décimales et les négatifs', () => {
    expect(parseNextNumber('')).toBeNull();
    expect(parseNextNumber('0')).toBeNull();
    expect(parseNextNumber('12,5')).toBeNull();
    expect(parseNextNumber('-3')).toBeNull();
    expect(parseNextNumber('1000000000')).toBeNull();
  });
});
