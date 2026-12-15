import { describe, expect, it } from 'vitest';
import {
  availableKpis,
  isKpiVisible,
  KPI_GROUP,
  KPI_IDS,
  parseKpiChoices,
  withKpiChoice,
} from './kpi-cards';

describe('cartes de l’accueil', () => {
  it('par défaut : les 8 indicateurs du cahier, dans l’ordre de l’écran', () => {
    expect(KPI_IDS.filter((id) => isKpiVisible(id, {}))).toEqual([
      'revenue',
      'collect',
      'margin',
      'restock',
      'stockValue',
      'purchases',
      'openOrders',
      'quotes',
    ]);
  });

  it('chaque carte appartient à une section de l’API', () => {
    expect(KPI_IDS.every((id) => ['sales', 'stock', 'purchases'].includes(KPI_GROUP[id]))).toBe(true);
  });

  it('le choix de la personne l’emporte sur la valeur par défaut', () => {
    const choices = { collected: true, quotes: false };
    expect(isKpiVisible('collected', choices)).toBe(true);
    expect(isKpiVisible('quotes', choices)).toBe(false);
    expect(isKpiVisible('revenue', choices)).toBe(true);
  });

  it('n’enregistre que les écarts avec la valeur par défaut', () => {
    expect(withKpiChoice({}, 'collected', true)).toEqual({ collected: true });
    expect(withKpiChoice({ collected: true }, 'collected', false)).toEqual({});
    expect(withKpiChoice({}, 'quotes', false)).toEqual({ quotes: false });
    expect(withKpiChoice({ quotes: false }, 'quotes', true)).toEqual({});
  });

  it('lecture tolérante : texte absent, illisible, ou clés inconnues ignorées', () => {
    expect(parseKpiChoices(null)).toEqual({});
    expect(parseKpiChoices('{pas du json')).toEqual({});
    expect(parseKpiChoices('[true]')).toEqual({});
    expect(parseKpiChoices('"collected"')).toEqual({});
    expect(parseKpiChoices('{"collected":true,"quotes":"non","inconnue":true}')).toEqual({ collected: true });
  });

  it('cartes proposées selon le rôle', () => {
    const none = {
      sales: false,
      margin: false,
      stock: false,
      stockValue: false,
      purchases: false,
      revenueWithTax: false,
    };
    // Commercial : ses ventes seulement, sans marge ni CA TTC (entreprise non assujettie)
    expect(availableKpis({ ...none, sales: true })).toEqual([
      'revenue',
      'collect',
      'collected',
      'invoiceCount',
      'averageInvoice',
      'overCreditLimit',
      'openOrders',
      'quotes',
    ]);
    // Stock sans prix d'achat : pas de valeur du stock
    expect(availableKpis({ ...none, stock: true })).toEqual(['restock', 'activeProducts']);
    expect(availableKpis({ ...none, purchases: true })).toEqual([
      'purchases',
      'purchasesReceived',
      'ordersToReceive',
      'receiptsValidated',
    ]);
    const admin = { sales: true, margin: true, stock: true, stockValue: true, purchases: true, revenueWithTax: true };
    expect(availableKpis(admin)).toEqual([...KPI_IDS]);
  });
});
