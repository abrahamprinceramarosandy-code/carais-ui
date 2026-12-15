import { describe, expect, it } from 'vitest';
import {
  DEFAULT_COLLECTION_STATE,
  parseCollectionParams,
  serializeCollectionParams,
  toCollectionQuery,
  toInvoiceQuery,
} from './collection-list-params';

describe('paramètres de la liste « À encaisser »', () => {
  it('par défaut : factures en retard (maquette 04)', () => {
    expect(parseCollectionParams(new URLSearchParams())).toEqual(DEFAULT_COLLECTION_STATE);
    expect(DEFAULT_COLLECTION_STATE.tab).toBe('invoices');
    expect(toInvoiceQuery(DEFAULT_COLLECTION_STATE)).toEqual({ page: 1, pageSize: 20, overdue: true });
  });

  it('factures : tranche exacte (minimum et maximum), sauf « plus de 90 jours »', () => {
    expect(toInvoiceQuery({ ...DEFAULT_COLLECTION_STATE, aging: '31', q: 'soa', salesRepId: 'u1' })).toEqual({
      page: 1,
      pageSize: 20,
      overdue: true,
      q: 'soa',
      minDaysOverdue: 31,
      maxDaysOverdue: 60,
      salesRepId: 'u1',
    });
    expect(toInvoiceQuery({ ...DEFAULT_COLLECTION_STATE, aging: '91' })).toEqual({
      page: 1,
      pageSize: 20,
      overdue: true,
      minDaysOverdue: 91,
    });
  });

  it('clients en retard (vue=clients) : du plus gros montant en retard au plus petit', () => {
    const state = parseCollectionParams(new URLSearchParams('vue=clients'));
    expect(state.tab).toBe('overdue');
    expect(serializeCollectionParams(state).toString()).toBe('vue=clients');
    expect(toCollectionQuery(state)).toEqual({
      page: 1,
      pageSize: 20,
      overdueOnly: true,
      sort: 'overdueAmount',
      order: 'desc',
    });
  });

  it('la facture choisie ne reste dans l’URL qu’avec son client', () => {
    expect(
      serializeCollectionParams({ ...DEFAULT_COLLECTION_STATE, client: 'c1', invoice: 'i1' }).toString(),
    ).toBe('client=c1&facture=i1');
    expect(serializeCollectionParams({ ...DEFAULT_COLLECTION_STATE, invoice: 'i1' }).toString()).toBe('');
  });

  it('lit l’URL en français et l’écrit sans les valeurs par défaut', () => {
    const state = parseCollectionParams(
      new URLSearchParams('vue=tous&retard=61&commercial=u1&tri=prochaine-action&ordre=asc&client=c1&page=2'),
    );
    expect(state).toMatchObject({
      tab: 'all',
      aging: '61',
      salesRepId: 'u1',
      sort: 'nextActionDate',
      order: 'asc',
      client: 'c1',
      page: 2,
    });
    expect(parseCollectionParams(serializeCollectionParams(state))).toEqual(state);
    expect(serializeCollectionParams(DEFAULT_COLLECTION_STATE).toString()).toBe('');
  });

  it('ignore une tranche ou un tri inconnus', () => {
    expect(parseCollectionParams(new URLSearchParams('retard=45&tri=ville'))).toMatchObject({
      aging: '',
      sort: 'overdueAmount',
    });
  });

  it('tous les clients qui doivent : overdueOnly=false, sauf si une tranche de retard est choisie', () => {
    expect(toCollectionQuery({ ...DEFAULT_COLLECTION_STATE, tab: 'all' })).toMatchObject({
      overdueOnly: false,
    });
    expect(toCollectionQuery({ ...DEFAULT_COLLECTION_STATE, tab: 'all', aging: '31' })).toMatchObject({
      overdueOnly: true,
      minDaysOverdue: 31,
    });
  });
});
