import { describe, expect, it } from 'vitest';
import { buildAlerts } from './alerts';

const collection = {
  totalDue: 7250000,
  overdueAmount: 2900000,
  overdueInvoiceCount: 3,
  overdueCustomerCount: 2,
  aging: [],
  agendaCount: 2,
  pendingPromises: { count: 1, amount: 500000 },
  promisesDueToday: { count: 1, amount: 500000 },
  brokenPromises: { count: 0, amount: 0 },
};

const stock = { productCount: 120, lowCount: 4, outCount: 2, dormantCount: 0, stockValue: null };

describe('buildAlerts', () => {
  it('garde les alertes non vides, de la plus urgente à la moins urgente, avec leur liste filtrée', () => {
    expect(buildAlerts({ collection, stock, overCreditCount: 1 })).toEqual([
      { id: 'overdueInvoices', count: 3, tone: 'danger', href: '/a-encaisser' },
      { id: 'agendaToday', count: 2, tone: 'info', href: '/a-encaisser' },
      { id: 'restock', count: 6, tone: 'warning', href: '/stock?etat=a-commander' },
      { id: 'overCredit', count: 1, tone: 'warning', href: '/clients?plafond=1' },
    ]);
  });

  it('rôle sans recouvrement (magasinier) : seulement le stock', () => {
    expect(buildAlerts({ stock: { ...stock, dormantCount: 5 } }).map((alert) => alert.id)).toEqual([
      'restock',
      'dormant',
    ]);
  });

  it('rien à signaler ou rien de chargé : aucune alerte', () => {
    expect(buildAlerts({})).toEqual([]);
  });
});
