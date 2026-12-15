import { describe, expect, it } from 'vitest';
import { can, canAny } from './permissions';

describe('can (matrice §2.1)', () => {
  it('donne tout à l’administrateur', () => {
    expect(can('ADMIN', 'settings.manage')).toBe(true);
    expect(can('ADMIN', 'stock.viewPurchasePrice')).toBe(true);
  });

  it('réserve les paramètres à l’administrateur', () => {
    expect(can('SALES', 'settings.manage')).toBe(false);
    expect(can('WAREHOUSE', 'settings.manage')).toBe(false);
    expect(can('MANAGER', 'settings.manage')).toBe(false);
  });

  it('cache les prix d’achat au commercial', () => {
    expect(can('SALES', 'stock.view')).toBe(true);
    expect(can('SALES', 'stock.viewPurchasePrice')).toBe(false);
  });

  it('cache les prix de vente au magasinier', () => {
    expect(can('WAREHOUSE', 'stock.viewSalePrice')).toBe(false);
    expect(can('WAREHOUSE', 'stock.viewPurchasePrice')).toBe(true);
    expect(can('SALES', 'stock.viewSalePrice')).toBe(true);
  });

  it('réserve la validation d’inventaire à l’administrateur', () => {
    expect(can('ADMIN', 'inventory.validate')).toBe(true);
    expect(can('WAREHOUSE', 'inventory.validate')).toBe(false);
    expect(can('WAREHOUSE', 'stock.edit')).toBe(true);
  });

  it('prive le magasinier du dashboard, des clients et du recouvrement', () => {
    expect(can('WAREHOUSE', 'dashboard.view')).toBe(false);
    expect(can('WAREHOUSE', 'customers.view')).toBe(false);
    expect(can('WAREHOUSE', 'collections.view')).toBe(false);
  });

  it('laisse le magasinier gérer le stock, les BL et les réceptions', () => {
    expect(can('WAREHOUSE', 'stock.edit')).toBe(true);
    expect(can('WAREHOUSE', 'deliveryNotes.edit')).toBe(true);
    expect(can('WAREHOUSE', 'purchases.receive')).toBe(true);
    expect(can('WAREHOUSE', 'purchases.edit')).toBe(false);
  });

  it('donne la lecture des clients au gestionnaire, sans écriture', () => {
    expect(can('MANAGER', 'customers.view')).toBe(true);
    expect(can('MANAGER', 'customers.edit')).toBe(false);
  });

  it('laisse le magasinier lire les commandes à livrer, sans encaisser', () => {
    expect(can('WAREHOUSE', 'orders.view')).toBe(true);
    expect(can('WAREHOUSE', 'sales.view')).toBe(false);
    expect(can('WAREHOUSE', 'payments.edit')).toBe(false);
  });

  it('réserve la création des BL au magasinier et à l’administrateur', () => {
    expect(can('SALES', 'deliveryNotes.edit')).toBe(false);
    expect(can('MANAGER', 'deliveryNotes.edit')).toBe(false);
  });

  it('laisse le commercial encaisser ; seul l’administrateur annule un paiement', () => {
    expect(can('SALES', 'payments.edit')).toBe(true);
    expect(can('SALES', 'payments.cancel')).toBe(false);
    expect(can('ADMIN', 'payments.cancel')).toBe(true);
    expect(can('MANAGER', 'payments.cancel')).toBe(false);
    expect(can('WAREHOUSE', 'payments.cancel')).toBe(false);
  });

  it('réserve le choix du commercial d’un client à l’administrateur', () => {
    expect(can('ADMIN', 'customers.assignSalesRep')).toBe(true);
    expect(can('SALES', 'customers.assignSalesRep')).toBe(false);
    expect(can('MANAGER', 'customers.assignSalesRep')).toBe(false);
  });

  it('réserve l’annulation d’une facture validée à l’administrateur', () => {
    expect(can('ADMIN', 'invoices.cancel')).toBe(true);
    expect(can('MANAGER', 'invoices.cancel')).toBe(false);
    expect(can('SALES', 'invoices.cancel')).toBe(false);
  });

  it('réserve les marges à l’administrateur', () => {
    expect(can('ADMIN', 'margins.view')).toBe(true);
    expect(can('MANAGER', 'margins.view')).toBe(false);
  });

  it('refuse tout sans rôle', () => {
    expect(can(null, 'stock.view')).toBe(false);
    expect(can(undefined, 'stock.view')).toBe(false);
  });
});

describe('canAny', () => {
  it('accepte si au moins une permission est accordée', () => {
    expect(canAny('WAREHOUSE', ['sales.view', 'deliveryNotes.view'])).toBe(true);
    expect(canAny('WAREHOUSE', ['sales.view', 'customers.view'])).toBe(false);
  });
});
