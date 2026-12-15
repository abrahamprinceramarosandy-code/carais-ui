import { describe, expect, it } from 'vitest';
import { priceRequestActions, purchaseOrderActions, receiptActions, receiptControl } from './purchase-status';

describe('priceRequestActions', () => {
  it('brouillon : modifier, envoyer, annuler ; pas de saisie de réponse ni de comparatif', () => {
    expect(priceRequestActions({ status: 'DRAFT', answeredCount: 0 })).toEqual({
      edit: true,
      send: true,
      recordOffers: false,
      close: false,
      cancel: true,
      compare: false,
    });
  });

  it('envoyée : réponses, clôture, annulation ; comparatif dès la première réponse', () => {
    expect(priceRequestActions({ status: 'SENT', answeredCount: 0 })).toMatchObject({
      edit: false,
      recordOffers: true,
      close: true,
      cancel: true,
      compare: false,
    });
    expect(priceRequestActions({ status: 'SENT', answeredCount: 1 }).compare).toBe(true);
  });

  it('clôturée : comparatif seulement ; annulée : rien', () => {
    expect(priceRequestActions({ status: 'CLOSED', answeredCount: 2 })).toEqual({
      edit: false,
      send: false,
      recordOffers: false,
      close: false,
      cancel: false,
      compare: true,
    });
    expect(Object.values(priceRequestActions({ status: 'CANCELLED', answeredCount: 2 }))).not.toContain(true);
  });

  it('lecture seule (magasinier) : comparatif seulement, aucune écriture', () => {
    expect(priceRequestActions({ status: 'DRAFT', answeredCount: 0 }, false)).toEqual({
      edit: false,
      send: false,
      recordOffers: false,
      close: false,
      cancel: false,
      compare: false,
    });
    expect(priceRequestActions({ status: 'SENT', answeredCount: 2 }, false)).toEqual({
      edit: false,
      send: false,
      recordOffers: false,
      close: false,
      cancel: false,
      compare: true,
    });
  });
});

describe('purchaseOrderActions', () => {
  it('brouillon : modifier, envoyer, annuler ; pas encore de réception', () => {
    expect(purchaseOrderActions({ status: 'DRAFT', goodsReceipts: [] })).toEqual({
      edit: true,
      send: true,
      receive: false,
      cancel: true,
    });
  });

  it('envoyé ou partiellement reçu : réception ; annulation seulement sans réception', () => {
    expect(purchaseOrderActions({ status: 'SENT', goodsReceipts: [] })).toMatchObject({
      receive: true,
      cancel: true,
    });
    expect(purchaseOrderActions({ status: 'SENT', goodsReceipts: [{}] }).cancel).toBe(false);
    expect(purchaseOrderActions({ status: 'PARTIALLY_RECEIVED', goodsReceipts: [{}] })).toMatchObject({
      receive: true,
      cancel: false,
      edit: false,
    });
  });

  it('reçu ou annulé : plus rien', () => {
    for (const status of ['RECEIVED', 'CANCELLED'] as const) {
      expect(Object.values(purchaseOrderActions({ status, goodsReceipts: [] }))).not.toContain(true);
    }
  });
});

describe('receiptActions', () => {
  it('seul un brouillon se modifie, se valide ou se supprime', () => {
    expect(receiptActions('DRAFT')).toEqual({ edit: true, validate: true, remove: true });
    expect(receiptActions('VALIDATED')).toEqual({ edit: false, validate: false, remove: false });
  });
});

describe('receiptControl', () => {
  it('complet, manque ou surplus, quantités décimales comprises', () => {
    expect(receiptControl(200, 200)).toEqual({ kind: 'complete' });
    expect(receiptControl(150, 120)).toEqual({ kind: 'missing', quantity: 30 });
    expect(receiptControl(40, 42)).toEqual({ kind: 'surplus', quantity: 2 });
    expect(receiptControl(2.5, 2.2)).toEqual({ kind: 'missing', quantity: 0.3 });
    expect(receiptControl(10, 0)).toEqual({ kind: 'missing', quantity: 10 });
  });
});
