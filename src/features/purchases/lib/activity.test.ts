import { describe, expect, it } from 'vitest';
import { activityNumbers, activityText, purchaseActivityKey } from './activity';

describe('journal des documents d’achat', () => {
  it('reconnaît les actions en snake_case ou camelCase, « autre » sinon', () => {
    expect(purchaseActivityKey('created')).toBe('created');
    expect(purchaseActivityKey('offer_recorded')).toBe('offerRecorded');
    expect(purchaseActivityKey('status_changed')).toBe('statusChanged');
    expect(purchaseActivityKey('purchase_order_created')).toBe('ordered');
    expect(purchaseActivityKey('orders_created')).toBe('ordered');
    expect(purchaseActivityKey('mystere')).toBe('other');
  });

  it('lit un détail texte ou un objet { name } / { number }', () => {
    const entry = (details: Record<string, unknown>) => ({ id: 'a', action: 'x', createdAt: '', details });
    expect(activityText(entry({ to: 'SENT' }), 'to')).toBe('SENT');
    expect(activityText(entry({ supplier: { id: 's', name: 'Ets Rabe' } }), 'supplier')).toBe('Ets Rabe');
    expect(activityText(entry({ purchaseOrder: { number: 'BC-0001' } }), 'purchaseOrder')).toBe('BC-0001');
    expect(activityText(entry({}), 'to')).toBe('');
  });

  it('liste les bons de commande créés d’un coup (orders_created, constaté le 21/10)', () => {
    const entry = (details: Record<string, unknown>) => ({ id: 'a', action: 'x', createdAt: '', details });
    const keys = ['number', 'purchaseOrder'] as const;
    expect(
      activityNumbers(entry({ purchaseOrders: ['BC-0001', 'BC-0002'] }), 'purchaseOrders', keys),
    ).toEqual(['BC-0001', 'BC-0002']);
    expect(activityNumbers(entry({ number: 'BC-0003' }), 'purchaseOrders', keys)).toEqual(['BC-0003']);
    expect(activityNumbers(entry({}), 'purchaseOrders', keys)).toEqual([]);
  });
});
