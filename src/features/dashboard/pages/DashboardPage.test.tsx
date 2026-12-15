// @vitest-environment jsdom
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Role } from '@/shared/auth/types';
import { apiError, apiOk, renderApp } from '@/test/render-app';
import DashboardPage from './DashboardPage';

const { get } = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('@/shared/api/client', () => ({ api: { GET: get, POST: vi.fn(), PATCH: vi.fn(), DELETE: vi.fn() } }));

const NOW = '2026-11-01T00:00:00.000Z';

function dashboard(role: Role) {
  return {
    period: { from: NOW, to: NOW, previousFrom: NOW, previousTo: NOW },
    sales: {
      revenue: 1_500_000,
      previousRevenue: 0,
      revenueWithTax: 1_500_000,
      invoiceCount: 12,
      averageInvoice: 125_000,
      collected: 900_000,
      previousCollected: 0,
      outstanding: 600_000,
      overdueAmount: 0,
      quotes: { count: 4, amount: 0 },
      quoteConversionRate: null,
      openOrders: { count: 2, amount: 0 },
      overCreditLimit: 3,
    },
    margin: role === 'ADMIN' ? { grossMargin: 300_000, marginRate: 20, previousGrossMargin: 0 } : null,
    stock:
      role === 'SALES'
        ? null
        : {
            activeProducts: 42,
            lowStockCount: 1,
            outOfStockCount: 0,
            stockValue: 8_000_000,
            deliveriesToDo: 0,
            dormantCount: 0,
          },
    purchases:
      role === 'SALES'
        ? null
        : {
            ordered: { count: 1, amount: 50_000, amountWithTax: 50_000 },
            previousOrderedAmount: 0,
            receivedAmount: 40_000,
            ordersToReceive: { count: 2, amount: 70_000 },
            lateOrders: 0,
            receiptsValidated: 1,
            draftReceipts: 0,
          },
  };
}

/** Accueil avec les indicateurs ; les autres blocs (graphique, tops, à faire) restent en erreur, sans importance ici. */
async function setup(role: Role = 'ADMIN') {
  get.mockImplementation((path: string) =>
    Promise.resolve(path === '/api/v1/dashboard' ? apiOk(dashboard(role)) : apiError(403, 'Accès refusé.')),
  );
  const view = renderApp(<DashboardPage />, { path: '/', url: '/', role });
  await screen.findByRole('link', { name: 'À encaisser' });
  return view;
}

const cardLabels = () => screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent);

describe('DashboardPage : choix des indicateurs', () => {
  beforeEach(() => {
    get.mockReset();
    window.localStorage.clear();
  });

  it('par défaut : les indicateurs du cahier, sans les nouveaux', async () => {
    await setup();
    expect(screen.getByRole('link', { name: 'Ventes du mois' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Marge brute' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Encaissé' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Panier moyen' })).not.toBeInTheDocument();
  });

  it('ajoute et retire des cartes ; le choix est gardé pour la personne', async () => {
    const { user, unmount } = await setup();
    await user.click(screen.getByRole('button', { name: 'Choisir les indicateurs' }));
    const dialog = await screen.findByRole('dialog', { name: 'Indicateurs de l’accueil' });

    await user.click(within(dialog).getByRole('checkbox', { name: 'Encaissé sur la période' }));
    await user.click(within(dialog).getByRole('checkbox', { name: 'Devis de la période' }));
    await user.click(within(dialog).getByRole('button', { name: 'Terminé' }));

    expect(screen.getByRole('link', { name: 'Encaissé' })).toHaveAttribute(
      'href',
      expect.stringMatching(/^\/ventes\/paiements\?du=/) as string,
    );
    expect(screen.getByText('900 000')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Devis de la période' })).not.toBeInTheDocument();
    expect(JSON.parse(window.localStorage.getItem('carais:accueil-indicateurs:u-admin') ?? '')).toEqual({
      collected: true,
      quotes: false,
    });

    unmount();
    await setup();
    expect(screen.getByRole('link', { name: 'Encaissé' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Devis de la période' })).not.toBeInTheDocument();
  });

  it('revient aux indicateurs par défaut', async () => {
    window.localStorage.setItem('carais:accueil-indicateurs:u-admin', '{"collected":true,"revenue":false}');
    const { user } = await setup();
    expect(cardLabels()).toContain('Encaissé');
    expect(cardLabels()).not.toContain('Ventes du mois');

    await user.click(screen.getByRole('button', { name: 'Choisir les indicateurs' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Revenir aux indicateurs par défaut' }));
    await user.click(within(dialog).getByRole('button', { name: 'Terminé' }));

    expect(cardLabels()).toContain('Ventes du mois');
    expect(cardLabels()).not.toContain('Encaissé');
    expect(window.localStorage.getItem('carais:accueil-indicateurs:u-admin')).toBeNull();
  });

  it('commercial : seulement ses indicateurs de vente (ni marge, ni stock, ni achats, ni CA TTC)', async () => {
    const { user } = await setup('SALES');
    await user.click(screen.getByRole('button', { name: 'Choisir les indicateurs' }));
    const dialog = await screen.findByRole('dialog');
    const names = within(dialog)
      .getAllByRole('checkbox')
      .map((box) => dialog.querySelector(`label[for="${box.id}"]`)?.textContent);
    expect(names).toEqual([
      'Chiffre d’affaires',
      'À encaisser',
      'Encaissé sur la période',
      'Nombre de factures',
      'Panier moyen',
      'Clients au-delà de leur plafond',
      'Commandes à livrer',
      'Devis de la période',
    ]);
  });

  it('aucune carte choisie : message et accès au choix', async () => {
    window.localStorage.setItem(
      'carais:accueil-indicateurs:u-admin',
      JSON.stringify({
        revenue: false,
        collect: false,
        margin: false,
        restock: false,
        stockValue: false,
        purchases: false,
        openOrders: false,
        quotes: false,
      }),
    );
    get.mockImplementation((path: string) =>
      Promise.resolve(
        path === '/api/v1/dashboard' ? apiOk(dashboard('ADMIN')) : apiError(403, 'Accès refusé.'),
      ),
    );
    renderApp(<DashboardPage />, { path: '/', url: '/', role: 'ADMIN' });
    expect(await screen.findByText('Aucun indicateur affiché.')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Choisir les indicateurs' })).toHaveLength(2);
  });
});
