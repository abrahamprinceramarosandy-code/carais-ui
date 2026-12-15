// @vitest-environment jsdom
import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addDaysIsoDate, todayIsoDate } from '@/shared/lib/format/date';
import type { Role } from '@/shared/auth/types';
import { apiOk, renderApp } from '@/test/render-app';
import CollectionPage from './CollectionPage';

const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/shared/api/client', () => ({ api: { GET: get, POST: post, PATCH: vi.fn(), DELETE: vi.fn() } }));

const page = <T,>(items: T[]) => ({ items, total: items.length, page: 1, pageSize: 20 });

const summary = {
  totalDue: 7250000,
  overdueAmount: 2900000,
  overdueInvoiceCount: 3,
  overdueCustomerCount: 2,
  aging: [
    { bucket: '1-30', amount: 900000, invoiceCount: 1 },
    { bucket: '31-60', amount: 2000000, invoiceCount: 1 },
    { bucket: '61-90', amount: 0, invoiceCount: 0 },
    { bucket: '90+', amount: 0, invoiceCount: 0 },
  ],
  agendaCount: 0,
  pendingPromises: { count: 0, amount: 0 },
  promisesDueToday: { count: 1, amount: 800000 },
  brokenPromises: { count: 0, amount: 0 },
};

const row = {
  customer: { id: 'c1', name: 'Épicerie Soa', phone: '+261341234567' },
  salesRep: null,
  balance: 1200000,
  overdueAmount: 1200000,
  overdueInvoiceCount: 1,
  daysOverdue: 45,
  lastAction: { type: 'REMINDER', channel: 'WHATSAPP', date: '2026-09-28T08:00:00Z', user: 'Hanta' },
  nextActionDate: null,
  pendingPromise: null,
  brokenPromiseCount: 0,
};

const customer = {
  id: 'c1',
  name: 'Épicerie Soa',
  phone: '+261341234567',
  balance: 1200000,
  overdueAmount: 1200000,
};

const invoice = {
  id: 'i1',
  number: 'F-0198',
  status: 'ISSUED',
  isOverdue: true,
  daysOverdue: 45,
  customer: { id: 'c1', name: 'Épicerie Soa' },
  issueDate: '2026-08-05T00:00:00.000Z',
  dueDate: '2026-08-19T00:00:00.000Z',
  total: 1200000,
  amountPaid: 0,
  balanceDue: 1200000,
  collection: {
    reminderCount: 2,
    lastAction: { type: 'REMINDER', channel: 'WHATSAPP', date: '2026-09-28T08:00:00Z' },
    nextActionDate: '2026-10-25T00:00:00.000Z',
  },
};

/** Compteurs des pastilles (l'API ne les filtre pas par état). */
const counts = {
  all: 4,
  DRAFT: 0,
  ISSUED: 3,
  PARTIALLY_PAID: 0,
  PAID: 1,
  CANCELLED: 0,
  overdue: 2,
  upcoming: 1,
};

const invoice2 = {
  ...invoice,
  id: 'i2',
  number: 'F-0205',
  daysOverdue: 31,
  dueDate: '2026-09-02T00:00:00.000Z',
  balanceDue: 800000,
  collection: { reminderCount: 0, lastAction: null, nextActionDate: null },
};

const upcoming = {
  ...invoice,
  id: 'i3',
  number: 'F-0231',
  isOverdue: false,
  daysOverdue: 0,
  dueDate: '2026-12-20T00:00:00.000Z',
  balanceDue: 640000,
  collection: { reminderCount: 0, lastAction: null, nextActionDate: null },
};

const preview = {
  invoice: {
    id: 'i1',
    number: 'F-0198',
    dueDate: invoice.dueDate,
    total: 1200000,
    balanceDue: 1200000,
    daysOverdue: 45,
  },
  customer: { id: 'c1', name: 'Épicerie Soa', phone: '+261341234567' },
  template: { id: 't2', name: 'Deuxième rappel' },
  templates: [
    { id: 't1', name: 'Rappel aimable', minDaysOverdue: 1, suggested: false },
    { id: 't2', name: 'Deuxième rappel', minDaysOverdue: 15, suggested: true },
  ],
  message: 'Bonjour Épicerie Soa, la facture F-0198 de 1 200 000 Ar reste due.',
  whatsappUrl: 'https://wa.me/261341234567?text=Bonjour',
  reminderCount: 1,
  lastReminder: { date: '2026-09-28T08:00:00Z', template: 'Rappel aimable', user: 'Hanta' },
};

function setup(role: Role = 'MANAGER', url = '/a-encaisser?client=c1') {
  get.mockImplementation((path: string, options?: { params?: { query?: Record<string, unknown> } }) => {
    const query = options?.params?.query ?? {};
    switch (path) {
      case '/api/v1/collection/summary':
        return Promise.resolve(apiOk(summary));
      case '/api/v1/collection/agenda':
        return Promise.resolve(apiOk(page([])));
      case '/api/v1/collection/customers':
        return Promise.resolve(apiOk(page([row])));
      case '/api/v1/customers/{id}':
        return Promise.resolve(apiOk(customer));
      case '/api/v1/invoices': {
        const list = (items: unknown[]) =>
          Promise.resolve(apiOk({ ...page(items), totals: { total: 0, balanceDue: 0 }, counts }));
        if (query.overdue === true) return list([invoice2, invoice]);
        if (query.overdue === false) return list([upcoming]);
        // Factures ouvertes du client : émises et payées en partie en une requête
        return list(Array.isArray(query.status) ? [invoice, invoice2] : []);
      }
      case '/api/v1/invoices/{id}/reminder':
        return Promise.resolve(apiOk(preview));
      case '/api/v1/customers/{id}/collection-actions':
        return Promise.resolve(apiOk(page([])));
      case '/api/v1/payment-promises':
        return Promise.resolve(apiOk(page([])));
      case '/api/v1/customers/sales-reps':
        return Promise.resolve(apiOk([]));
      default:
        return Promise.reject(new Error(`GET inattendu : ${path}`));
    }
  });
  return renderApp(<CollectionPage />, { path: '/a-encaisser', url, role });
}

describe('CollectionPage (maquette 04)', () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('liste par défaut : factures en retard avec leur suivi (cahier §6.7)', async () => {
    const { user } = setup('MANAGER', '/a-encaisser');
    expect(await screen.findByRole('button', { name: 'En retard (2)' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: 'À venir (1)' })).toHaveAttribute('aria-pressed', 'false');
    // Toutes les impayées = émises + payées en partie
    expect(screen.getByRole('button', { name: 'Toutes (3)' })).toBeInTheDocument();
    expect((await screen.findAllByText(/F-0198 · échue le 19\/08\/2026/)).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Relance WhatsApp, 28\/09\/2026 · 2 relances/).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Aucune relance').length).toBeGreaterThan(0);
    expect(get).toHaveBeenCalledWith('/api/v1/invoices', {
      params: { query: { page: 1, pageSize: 20, overdue: true } },
      signal: expect.any(AbortSignal) as AbortSignal,
    });
    expect(get).not.toHaveBeenCalledWith('/api/v1/collection/customers', expect.anything());

    // « Relancer » ouvre le client avec la facture choisie (et non la plus en retard)
    await user.click(screen.getByRole('link', { name: 'Relancer la facture F-0205 (Épicerie Soa)' }));
    expect(await screen.findByText('Facture F-0205')).toBeInTheDocument();
  });

  it('« À venir » : factures pas encore échues (overdue=false), sans tranche de retard', async () => {
    const { user } = setup('MANAGER', '/a-encaisser?retard=31');
    await user.click(await screen.findByRole('button', { name: 'À venir (1)' }));
    expect((await screen.findAllByText(/F-0231 · à payer avant le 20\/12\/2026/)).length).toBeGreaterThan(0);
    expect(get).toHaveBeenCalledWith('/api/v1/invoices', {
      params: { query: { page: 1, pageSize: 20, overdue: false } },
      signal: expect.any(AbortSignal) as AbortSignal,
    });
    expect(screen.queryByLabelText('Retard')).not.toBeInTheDocument();
  });

  it('« Toutes » : factures émises et payées en partie (plusieurs statuts)', async () => {
    const { user } = setup('MANAGER', '/a-encaisser');
    await user.click(await screen.findByRole('button', { name: 'Toutes (3)' }));
    expect(get).toHaveBeenCalledWith('/api/v1/invoices', {
      params: { query: { page: 1, pageSize: 20, status: ['ISSUED', 'PARTIALLY_PAID'] } },
      signal: expect.any(AbortSignal) as AbortSignal,
    });
  });

  it('liste des clients : synthèse de l’API, ancienneté, clients en retard', async () => {
    setup('MANAGER', '/a-encaisser?vue=clients');
    expect(
      await screen.findByText('2 900 000 Ar', { normalizer: (text) => text.replace(/\s/g, ' ') }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Pas encore dû · 4\s350\s000\sAr/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clients en retard (2)' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect((await screen.findAllByText('Épicerie Soa')).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Relance WhatsApp, 28\/09\/2026/).length).toBeGreaterThan(0);
  });

  it('relance WhatsApp : message modifié envoyé, lien wa.me ouvert dans la fenêtre du clic', async () => {
    const target = { location: { href: '' }, close: vi.fn() };
    vi.spyOn(window, 'open').mockReturnValue(target as unknown as Window);
    post.mockResolvedValueOnce(
      apiOk(
        {
          action: { id: 'a1' },
          message: 'Bonjour, petit rappel.',
          whatsappUrl: 'https://wa.me/261341234567?text=Bonjour%2C',
        },
        201,
      ),
    );
    const { user } = setup();

    const message = await screen.findByLabelText('Message (modifiable)');
    expect(message).toHaveValue(preview.message);
    expect(screen.getByLabelText('Modèle de message')).toHaveValue('t2');
    await user.clear(message);
    await user.click(message);
    await user.paste('Bonjour, petit rappel.');
    await user.type(
      screen.getByLabelText('Prochaine relance (facultatif)'),
      addDaysIsoDate(todayIsoDate(), 3),
    );
    await user.click(screen.getByRole('button', { name: 'Envoyer par WhatsApp' }));

    expect(post).toHaveBeenCalledWith('/api/v1/invoices/{id}/reminders', {
      params: { path: { id: 'i1' } },
      body: {
        channel: 'WHATSAPP',
        message: 'Bonjour, petit rappel.',
        templateId: 't2',
        nextActionDate: addDaysIsoDate(todayIsoDate(), 3),
        nextActionNote: null,
      },
    });
    await vi.waitFor(() => {
      expect(target.location.href).toBe('https://wa.me/261341234567?text=Bonjour%2C');
    });
  });

  it('copier : message dans le presse-papiers puis relance « copiée » notée', async () => {
    post.mockResolvedValueOnce(
      apiOk({ action: { id: 'a1' }, message: preview.message, whatsappUrl: null }, 201),
    );
    // user-event installe son propre presse-papiers : on le relit après le clic
    const { user } = setup();

    await user.click(await screen.findByRole('button', { name: 'Copier' }));
    expect(await navigator.clipboard.readText()).toBe(preview.message);
    await vi.waitFor(() => {
      expect(post).toHaveBeenCalledWith('/api/v1/invoices/{id}/reminders', {
        params: { path: { id: 'i1' } },
        body: { channel: 'COPY', message: preview.message, templateId: 't2' },
      });
    });
  });

  it('promesse : refusée au-delà du reste dû, puis enregistrée sur la facture choisie', async () => {
    post.mockResolvedValueOnce(apiOk({ id: 'p1' }, 201));
    const { user } = setup();
    const date = addDaysIsoDate(todayIsoDate(), 2);

    await user.type(await screen.findByLabelText('Date promise'), date);
    await user.type(screen.getByLabelText('Montant promis'), '1300000');
    await user.click(screen.getByRole('button', { name: 'Noter la promesse' }));
    expect(await screen.findByText(/Le montant dépasse le reste à payer/)).toBeInTheDocument();

    await user.clear(screen.getByLabelText('Montant promis'));
    await user.type(screen.getByLabelText('Montant promis'), '800000');
    await user.selectOptions(screen.getByLabelText('Facture'), 'i1');
    await user.click(screen.getByRole('button', { name: 'Noter la promesse' }));
    expect(post).toHaveBeenCalledWith('/api/v1/customers/{id}/payment-promises', {
      params: { path: { id: 'c1' } },
      body: { promisedDate: date, amount: 800000, invoiceId: 'i1', comment: null },
    });
  });

  it('commercial : lecture seule (cahier §2.1), sans relance ni promesse', async () => {
    setup('SALES');
    expect(
      await screen.findByText(/Les relances, promesses et appels sont notés par le gestionnaire/),
    ).toBeInTheDocument();
    const invoices = screen.getByRole('heading', { name: 'Factures à encaisser' }).parentElement;
    expect(within(invoices ?? document.body).getByText(/F-0198/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Envoyer par WhatsApp' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Noter la promesse' })).not.toBeInTheDocument();
  });
});
