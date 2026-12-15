import { describe, expect, it } from 'vitest';
import { isFormPath } from './quick-actions';

describe('isFormPath (pas de « + » sur un formulaire)', () => {
  it.each([
    ['/clients/nouveau', true],
    ['/ventes/devis/d1/modifier', true],
    ['/ventes/factures/nouvelle', true],
    ['/ventes/commandes/c1/livrer', true],
    ['/ventes/factures/f1/encaisser', true],
    ['/achats/bons-de-commande/b1/recevoir', true],
    ['/ventes/encaisser', true],
    ['/clients', false],
    ['/ventes/devis/d1', false],
    ['/', false],
  ])('%s → %s', (path, expected) => {
    expect(isFormPath(path)).toBe(expected);
  });
});
