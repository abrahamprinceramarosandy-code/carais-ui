import { describe, expect, it } from 'vitest';
import type { CustomerDetail } from '../api/types';
import { customerToFormValues, EMPTY_CUSTOMER, toCreatePayload, toUpdatePayload } from './customer-schema';

describe('toCreatePayload', () => {
  it('envoie null pour les champs vides et laisse les valeurs par défaut à l’API', () => {
    const payload = toCreatePayload({ ...EMPTY_CUSTOMER, name: 'Épicerie Soa', phone: '034 12 345 67' });
    expect(payload).toEqual({
      type: 'COMPANY',
      name: 'Épicerie Soa',
      phone: '034 12 345 67',
      email: null,
      address: null,
      city: null,
      nif: null,
      stat: null,
      creditLimit: null,
      notes: null,
    });
    expect(payload).not.toHaveProperty('salesRepId');
    expect(payload).not.toHaveProperty('paymentTermId');
  });

  it('envoie le commercial, la condition et le plafond choisis', () => {
    const payload = toCreatePayload({
      ...EMPTY_CUSTOMER,
      salesRepId: 'u1',
      paymentTermId: 'p30',
      creditLimit: 5000000,
    });
    expect(payload).toMatchObject({ salesRepId: 'u1', paymentTermId: 'p30', creditLimit: 5000000 });
  });
});

describe('toUpdatePayload', () => {
  it('efface (null) un commercial ou une condition retirés', () => {
    expect(toUpdatePayload(EMPTY_CUSTOMER)).toMatchObject({ salesRepId: null, paymentTermId: null });
  });

  it('commercial en lecture seule : le commercial responsable n’est pas envoyé', () => {
    const payload = toUpdatePayload({ ...EMPTY_CUSTOMER, salesRepId: 'u2' }, { salesRepLocked: true });
    expect(payload).not.toHaveProperty('salesRepId');
    expect(payload).toMatchObject({ paymentTermId: null });
  });
});

describe('customerToFormValues', () => {
  it('convertit les null de l’API en champs vides', () => {
    const customer: CustomerDetail = {
      id: 'c1',
      type: 'INDIVIDUAL',
      name: 'Rabe',
      phone: '+261341234567',
      email: null,
      city: null,
      salesRep: { id: 'u1', fullName: 'Toky' },
      isActive: true,
      balance: 0,
      overdueAmount: 0,
      address: null,
      nif: null,
      stat: null,
      paymentTerm: null,
      creditLimit: 3000000,
      creditStatus: 'OK',
      notes: null,
      contacts: [],
      createdAt: '2026-10-16T04:46:34.820Z',
      updatedAt: '2026-10-16T04:46:34.820Z',
    };
    expect(customerToFormValues(customer)).toEqual({
      ...EMPTY_CUSTOMER,
      type: 'INDIVIDUAL',
      name: 'Rabe',
      phone: '+261 34 12 345 67',
      salesRepId: 'u1',
      creditLimit: 3000000,
    });
  });
});
