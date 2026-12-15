import { describe, expect, it } from 'vitest';
import type { TimelineEvent } from '../api/types';
import { isTimelineFilter, timelineBadge, timelineHref, timelineTypes } from './timeline';

const event = (fields: Partial<TimelineEvent> & Pick<TimelineEvent, 'type'>): TimelineEvent => ({
  id: 'e1',
  date: '2026-10-21T00:00:00.000Z',
  title: 'Événement',
  createdAt: '2026-10-21T08:00:00.000Z',
  ...fields,
});

describe('timelineBadge (statuts réels du 21/10)', () => {
  it('donne le badge de chaque document', () => {
    expect(timelineBadge(event({ type: 'QUOTE', status: 'CONVERTED' }))).toBe('quoteConverted');
    expect(timelineBadge(event({ type: 'SALES_ORDER', status: 'DELIVERED' }))).toBe('orderDelivered');
    expect(timelineBadge(event({ type: 'DELIVERY_NOTE', status: 'CANCELLED' }))).toBe('deliveryCancelled');
    expect(timelineBadge(event({ type: 'INVOICE', status: 'PARTIALLY_PAID' }))).toBe('invoicePartiallyPaid');
  });

  it('paiements et promesses', () => {
    expect(timelineBadge(event({ type: 'PAYMENT', status: 'RECEIVED' }))).toBe('paymentRecorded');
    expect(timelineBadge(event({ type: 'PAYMENT', status: 'CANCELLED' }))).toBe('paymentCancelled');
    expect(timelineBadge(event({ type: 'PROMISE', status: 'BROKEN' }))).toBe('promiseBroken');
  });

  it('pas de badge pour une action sans statut ni pour un statut inconnu', () => {
    expect(timelineBadge(event({ type: 'CALL', status: null }))).toBeNull();
    expect(timelineBadge(event({ type: 'REMINDER' }))).toBeNull();
    expect(timelineBadge(event({ type: 'INVOICE', status: 'MYSTERE' }))).toBeNull();
  });
});

describe('timelineHref', () => {
  it('ouvre la fiche du document (la facture d’un paiement ou d’une relance)', () => {
    expect(timelineHref({ type: 'INVOICE', id: 'f1', number: 'F-0012' })).toBe('/ventes/factures/f1');
    expect(timelineHref({ type: 'DELIVERY_NOTE', id: 'b1', number: 'BL-0003' })).toBe(
      '/ventes/livraisons/b1',
    );
    expect(timelineHref(null)).toBeNull();
  });
});

describe('filtres', () => {
  it('traduit une famille en paramètre `types` de l’API', () => {
    expect(timelineTypes('all')).toBeUndefined();
    expect(timelineTypes('documents')).toBe('QUOTE,SALES_ORDER,DELIVERY_NOTE,INVOICE');
    expect(timelineTypes('collection')).toBe('REMINDER,CALL,NOTE,PROMISE');
  });

  it('ne reconnaît que les familles connues dans l’URL', () => {
    expect(isTimelineFilter('payments')).toBe(true);
    expect(isTimelineFilter('toString')).toBe(false);
    expect(isTimelineFilter(null)).toBe(false);
  });
});
