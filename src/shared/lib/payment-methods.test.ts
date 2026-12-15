import { describe, expect, it } from 'vitest';
import { offeredPaymentMethods, PAYMENT_METHODS } from './payment-methods';

describe('offeredPaymentMethods', () => {
  it('ne propose que les moyens acceptés, dans l’ordre habituel', () => {
    expect(offeredPaymentMethods(['BANK_TRANSFER', 'MVOLA', 'CASH'])).toEqual([
      'CASH',
      'MVOLA',
      'BANK_TRANSFER',
    ]);
  });

  it('propose les 7 moyens si la liste est inconnue (route refusée au rôle) ou vide', () => {
    expect(offeredPaymentMethods(undefined)).toEqual([...PAYMENT_METHODS]);
    expect(offeredPaymentMethods([])).toEqual([...PAYMENT_METHODS]);
  });
});
