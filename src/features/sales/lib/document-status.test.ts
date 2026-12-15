import { describe, expect, it } from 'vitest';
import type { SalesOrder } from '../api/types';
import {
  deliveryNoteActions,
  invoiceActions,
  orderActions,
  orderInvoiceState,
  orderPrimaryAction,
  remainingToPrepare,
} from './document-status';

type Line = SalesOrder['lines'][number];
const line = (quantity: number, delivered = 0, prepared = 0): Line => ({
  id: `l${String(quantity)}`,
  position: 1,
  description: 'Ciment',
  quantity,
  deliveredQuantity: delivered,
  preparedQuantity: prepared,
  remainingQuantity: quantity - delivered,
  unitPrice: 1000,
  vatRate: 0,
  lineSubtotal: quantity * 1000,
  lineVat: 0,
  lineTotal: quantity * 1000,
});

const order = (overrides: Partial<SalesOrder> = {}): SalesOrder =>
  ({
    id: 'o1',
    number: 'C-0001',
    status: 'CONFIRMED',
    lines: [line(5)],
    deliveryNotes: [],
    ...overrides,
  }) as SalesOrder;

describe('remainingToPrepare', () => {
  it('reste à livrer moins le déjà préparé, jamais négatif', () => {
    expect(remainingToPrepare(line(5, 1, 2))).toBe(2);
    expect(remainingToPrepare(line(5, 5))).toBe(0);
    expect(remainingToPrepare(line(5, 0, 9))).toBe(0);
  });
});

describe('orderActions', () => {
  it('commande confirmée sans BL ni facture : tout est possible', () => {
    expect(orderActions(order(), 'none')).toEqual({ edit: true, deliver: true, invoice: true, cancel: true });
  });

  it('un BL préparé bloque la modification et l’annulation', () => {
    const withNote = order({
      lines: [line(5, 0, 2)],
      deliveryNotes: [{ id: 'b1', number: 'BL-1', status: 'PREPARED', deliveryDate: '2026-10-20' }],
    });
    expect(orderActions(withNote, 'none')).toMatchObject({ edit: false, cancel: false, deliver: true });
  });

  it('un BL annulé ne bloque rien', () => {
    const cancelled = order({
      deliveryNotes: [{ id: 'b1', number: 'BL-1', status: 'CANCELLED', deliveryDate: '2026-10-20' }],
    });
    expect(orderActions(cancelled, 'none')).toMatchObject({ edit: true, cancel: true });
  });

  it('tout est préparé : plus de BL', () => {
    expect(orderActions(order({ lines: [line(5, 0, 5)] }), 'none').deliver).toBe(false);
  });

  it('facturée : ni nouvelle facture ni annulation', () => {
    expect(orderActions(order(), 'invoiced')).toMatchObject({ invoice: false, cancel: false });
    expect(orderInvoiceState({ invoice: { id: 'i1', number: null, status: 'DRAFT' } })).toBe('invoiced');
    expect(orderInvoiceState({ invoice: null })).toBe('none');
  });

  it('livrée : seulement la facture', () => {
    const delivered = order({ status: 'DELIVERED', lines: [line(5, 5)] });
    expect(orderActions(delivered, 'none')).toEqual({
      edit: false,
      deliver: false,
      invoice: true,
      cancel: false,
    });
  });

  it('annulée : plus rien', () => {
    expect(orderActions(order({ status: 'CANCELLED' }), 'none')).toEqual({
      edit: false,
      deliver: false,
      invoice: false,
      cancel: false,
    });
  });
});

describe('orderPrimaryAction', () => {
  const all = { edit: true, deliver: true, invoice: true, cancel: true };
  it('livrer d’abord, si le rôle le peut, sinon facturer', () => {
    expect(orderPrimaryAction(all, true, true)).toBe('deliver');
    expect(orderPrimaryAction(all, false, true)).toBe('invoice');
    expect(orderPrimaryAction({ ...all, invoice: false }, false, true)).toBeNull();
  });
});

describe('deliveryNoteActions', () => {
  it('seul un BL préparé se modifie, se valide ou s’annule', () => {
    expect(deliveryNoteActions('PREPARED')).toEqual({ edit: true, validate: true, cancel: true });
    expect(deliveryNoteActions('DELIVERED')).toEqual({ edit: false, validate: false, cancel: false });
    expect(deliveryNoteActions('CANCELLED')).toEqual({ edit: false, validate: false, cancel: false });
  });
});

describe('invoiceActions', () => {
  it('brouillon : modifier, valider, supprimer', () => {
    expect(invoiceActions({ status: 'DRAFT' })).toEqual({
      edit: true,
      validate: true,
      remove: true,
      pay: false,
      cancel: false,
    });
  });

  it('émise ou payée en partie : encaisser et annuler (l’API refuse tant qu’un paiement est actif)', () => {
    expect(invoiceActions({ status: 'ISSUED' })).toMatchObject({ pay: true, cancel: true });
    expect(invoiceActions({ status: 'PARTIALLY_PAID' })).toMatchObject({ pay: true, cancel: true });
  });

  it('payée : annuler seulement ; annulée : plus d’action', () => {
    expect(invoiceActions({ status: 'PAID' })).toEqual({
      edit: false,
      validate: false,
      remove: false,
      pay: false,
      cancel: true,
    });
    expect(Object.values(invoiceActions({ status: 'CANCELLED' })).some(Boolean)).toBe(false);
  });
});

