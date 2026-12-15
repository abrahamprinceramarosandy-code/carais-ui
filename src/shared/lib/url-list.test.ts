import { describe, expect, it } from 'vitest';
import { fromUrl, readIsoDate, readPage } from './url-list';

describe('readPage', () => {
  it('lit un numéro de page valide', () => {
    expect(readPage(new URLSearchParams('page=3'))).toBe(3);
  });

  it('page absente, nulle, négative ou illisible : 1', () => {
    for (const query of ['', 'page=0', 'page=-2', 'page=abc']) {
      expect(readPage(new URLSearchParams(query))).toBe(1);
    }
  });
});

describe('readIsoDate', () => {
  it('garde une date AAAA-MM-JJ, vide sinon', () => {
    expect(readIsoDate('2026-10-28')).toBe('2026-10-28');
    expect(readIsoDate('28/10/2026')).toBe('');
    expect(readIsoDate(null)).toBe('');
  });
});

describe('fromUrl', () => {
  const map = { OUT: 'rupture', TO_ORDER: 'a-commander', all: 'tous' } as const;

  it('traduit le mot de l’URL, garde la valeur par défaut sinon', () => {
    expect(fromUrl(map, 'rupture', 'all')).toBe('OUT');
    expect(fromUrl(map, 'inconnu', 'all')).toBe('all');
    expect(fromUrl(map, null, 'all')).toBe('all');
  });
});
