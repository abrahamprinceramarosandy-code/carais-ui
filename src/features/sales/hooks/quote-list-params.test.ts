import { describe, expect, it } from 'vitest';
import {
  DEFAULT_QUOTE_STATE,
  hasQuoteFilters,
  parseQuoteParams,
  serializeQuoteParams,
  toQuoteQuery,
} from './quote-list-params';

describe('paramètres de la liste des devis', () => {
  it('lit l’URL en français et ignore les valeurs invalides', () => {
    const state = parseQuoteParams(
      new URLSearchParams('q=Soa&page=2&statut=envoye&commercial=u1&du=2026-10-01&au=pas-une-date'),
    );
    expect(state).toEqual({
      q: 'Soa',
      page: 2,
      status: 'SENT',
      salesRepId: 'u1',
      from: '2026-10-01',
      to: '',
    });
  });

  it('revient aux valeurs par défaut pour un statut ou une page inconnus', () => {
    expect(parseQuoteParams(new URLSearchParams('statut=perime&page=-3'))).toEqual(DEFAULT_QUOTE_STATE);
  });

  it('filtre « Expirés » (status=EXPIRED, renvoyé par l’API depuis le 21/10)', () => {
    expect(parseQuoteParams(new URLSearchParams('statut=expire')).status).toBe('EXPIRED');
  });

  it('fait l’aller-retour URL → état → URL', () => {
    const url = 'q=D-0012&page=3&statut=accepte&du=2026-09-01&au=2026-09-30';
    expect(serializeQuoteParams(parseQuoteParams(new URLSearchParams(url))).toString()).toBe(url);
  });

  it('n’envoie à l’API que les filtres renseignés', () => {
    expect(toQuoteQuery(DEFAULT_QUOTE_STATE)).toEqual({ page: 1, pageSize: 20 });
    expect(toQuoteQuery({ ...DEFAULT_QUOTE_STATE, status: 'DRAFT', from: '2026-10-01' })).toEqual({
      page: 1,
      pageSize: 20,
      status: 'DRAFT',
      from: '2026-10-01',
    });
  });

  it('sait si un filtre est actif', () => {
    expect(hasQuoteFilters(DEFAULT_QUOTE_STATE)).toBe(false);
    expect(hasQuoteFilters({ ...DEFAULT_QUOTE_STATE, to: '2026-10-31' })).toBe(true);
  });
});
