// @vitest-environment jsdom
import '@/shared/i18n';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { sessionKey } from '@/shared/auth/session';
import { makeUser } from '@/test/render-app';
import type { DocumentActivity } from '../api/types';
import {
  useDeliveryActivityLabel,
  useInvoiceActivityLabel,
  useOrderActivityLabel,
  useQuoteActivityLabel,
} from './useActivityLabels';

// La spec ne décrit pas `details` (type généré : objet vide) : les détails réels sont donnés tels quels
const entry = (action: string, details: Record<string, unknown> | null = null): DocumentActivity => ({
  id: action,
  action,
  details: details as unknown as DocumentActivity['details'],
  user: 'Admin Demo',
  createdAt: '2026-10-19T08:00:00Z',
});
const plain = (text: string) => text.replace(/\s/g, ' ');

// Les montants du journal passent par useMoney, qui lit la devise de la session
function withSession({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient();
  queryClient.setQueryData(sessionKey, { user: makeUser() });
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

describe('journal d’un devis (actions réelles du 19/10)', () => {
  const label = (activity: DocumentActivity) =>
    plain(renderHook(() => useQuoteActivityLabel()).result.current(activity));

  it.each([
    [entry('created', { total: 1800 }), 'Devis créé'],
    [entry('updated', { total: 13788 }), 'Devis modifié'],
    [entry('status_changed', { from: 'DRAFT', to: 'SENT' }), 'Passé à « Envoyé »'],
    [entry('status_changed', { from: 'SENT', to: 'REFUSED', reason: 'Prix' }), 'Passé à « Refusé »'],
    [entry('cancelled', { from: 'ACCEPTED', to: 'CANCELLED', reason: 'Test' }), 'Devis annulé'],
    [entry('converted', { to: 'CONVERTED', salesOrder: 'C-0001' }), 'Transformé en commande C-0001'],
    [entry('expired', { to: 'EXPIRED' }), 'Passé à « Expiré »'],
    [entry('mystere'), 'Action enregistrée'],
  ])('%#', (activity, text) => {
    expect(label(activity)).toBe(text);
  });
});

describe('journal d’une commande (actions réelles du 19/10)', () => {
  const label = (activity: DocumentActivity) =>
    plain(renderHook(() => useOrderActivityLabel()).result.current(activity));

  it.each([
    [entry('created', { quote: 'D-0005', number: 'C-0001' }), 'Commande créée depuis le devis D-0005'],
    [entry('created', { number: 'C-0002' }), 'Commande créée'],
    [entry('cancelled', { to: 'CANCELLED', reason: 'Test' }), 'Commande annulée'],
    [
      entry('delivered', { status: 'DELIVERED', deliveryNote: 'BL-0003' }),
      'Livraison BL-0003 validée : Livrée',
    ],
    [
      entry('delivered', { status: 'PARTIALLY_DELIVERED', deliveryNote: 'BL-0002' }),
      'Livraison BL-0002 validée : Partiellement livrée',
    ],
  ])('%#', (activity, text) => {
    expect(label(activity)).toBe(text);
  });
});

describe('journal d’une facture (actions réelles du 21/10)', () => {
  const label = (activity: DocumentActivity) =>
    plain(renderHook(() => useInvoiceActivityLabel(), { wrapper: withSession }).result.current(activity));

  it.each([
    [entry('validated', { total: 13000, number: 'F-0009' }), 'Facture validée : numéro F-0009'],
    [entry('payment_added', { amount: 20000, method: 'MVOLA' }), 'Paiement enregistré : 20 000 Ar'],
    [entry('payment_cancelled', { amount: 30000, reason: 'Billet refusé' }), 'Paiement annulé : 30 000 Ar'],
    [entry('reminder_sent', { channel: 'WHATSAPP', template: 'Relance' }), 'Relance envoyée par WhatsApp'],
    [entry('reminder_sent', { channel: 'COPY' }), 'Relance copiée pour envoi'],
  ])('%#', (activity, text) => {
    expect(label(activity)).toBe(text);
  });
});

describe('journal d’un bon de livraison (actions réelles du 21/10)', () => {
  const label = (activity: DocumentActivity) =>
    plain(renderHook(() => useDeliveryActivityLabel()).result.current(activity));

  it.each([
    [entry('created', { number: 'BL-0011', lineCount: 1 }), 'Bon de livraison préparé'],
    [
      entry('created', { number: 'BL-0008', invoice: 'F-0002', automatic: true }),
      'Créé automatiquement avec la facture F-0002',
    ],
    [entry('status_changed', { from: 'PREPARED', to: 'DELIVERED' }), 'Livraison validée : stock mis à jour'],
  ])('%#', (activity, text) => {
    expect(label(activity)).toBe(text);
  });
});
