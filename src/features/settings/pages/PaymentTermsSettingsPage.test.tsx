// @vitest-environment jsdom
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiOk, renderApp } from '@/test/render-app';
import PaymentTermsSettingsPage from './PaymentTermsSettingsPage';

const { get, post, patch } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), patch: vi.fn() }));
vi.mock('@/shared/api/client', () => ({ api: { GET: get, POST: post, PATCH: patch, DELETE: vi.fn() } }));

const terms = [
  { id: 't0', label: 'Comptant', days: 0, endOfMonth: false, isDefault: true, isActive: true },
  { id: 't-fdm', label: 'Fin de mois', days: 0, endOfMonth: true, isDefault: false, isActive: true },
  { id: 't30', label: '30 jours', days: 30, endOfMonth: false, isDefault: false, isActive: true },
  { id: 't45', label: '45 jours', days: 45, endOfMonth: false, isDefault: false, isActive: false },
];

async function setup() {
  get.mockImplementation((path: string) => {
    if (path === '/api/v1/payment-terms') return Promise.resolve(apiOk(terms));
    return Promise.reject(new Error(`GET inattendu : ${path}`));
  });
  const view = renderApp(<PaymentTermsSettingsPage />, {
    path: '/parametres/conditions-de-paiement',
    url: '/parametres/conditions-de-paiement',
  });
  await screen.findByText('30 jours');
  return view;
}

describe('PaymentTermsSettingsPage', () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
    patch.mockReset();
  });

  it('demande aussi les conditions désactivées et décrit chaque échéance', async () => {
    await setup();

    expect(get).toHaveBeenCalledWith(
      '/api/v1/payment-terms',
      expect.objectContaining({
        params: { query: { includeInactive: true } },
      }) as object,
    );
    expect(screen.getByText('Le client paie à réception')).toBeInTheDocument();
    expect(screen.getByText('Le client paie en fin de mois')).toBeInTheDocument();
    expect(screen.getByText('Le client paie sous 30 jours')).toBeInTheDocument();
    expect(screen.getByText('Par défaut')).toBeInTheDocument();
    expect(screen.getByText('Désactivée')).toBeInTheDocument();
  });

  it('choisit une autre condition par défaut (seul le champ modifié est envoyé)', async () => {
    patch.mockResolvedValueOnce(apiOk({ ...terms[1], isDefault: true }));
    const { user } = await setup();

    await user.click(screen.getByRole('button', { name: 'Actions pour « Fin de mois »' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Proposer par défaut' }));

    expect(patch).toHaveBeenCalledWith('/api/v1/payment-terms/{id}', {
      params: { path: { id: 't-fdm' } },
      body: { isDefault: true },
    });
  });

  it('ne propose pas de désactiver la condition par défaut', async () => {
    const { user } = await setup();

    await user.click(screen.getByRole('button', { name: 'Actions pour « Comptant »' }));
    const menu = await screen.findByRole('menu');
    expect(within(menu).queryByRole('menuitem', { name: 'Désactiver' })).not.toBeInTheDocument();
    expect(within(menu).getByRole('menuitem', { name: 'Modifier' })).toBeInTheDocument();
  });

  it('valide le délai et montre l’aperçu de l’échéance', async () => {
    post.mockResolvedValueOnce(
      apiOk({ id: 't15', label: '15 jours', days: 15, endOfMonth: false, isDefault: false, isActive: true }),
    );
    const { user } = await setup();

    await user.click(screen.getByRole('button', { name: 'Ajouter une condition' }));
    const dialog = await screen.findByRole('dialog');
    const days = within(dialog).getByLabelText('Délai en jours');
    await user.clear(days);
    await user.type(days, '400');
    await user.type(within(dialog).getByLabelText('Libellé'), '15 jours');
    await user.click(within(dialog).getByRole('button', { name: 'Enregistrer' }));
    expect(
      await within(dialog).findByText('Saisissez un nombre de jours entre 0 et 365.'),
    ).toBeInTheDocument();

    await user.clear(days);
    await user.type(days, '15');
    expect(within(dialog).getByText('Sur les documents : Le client paie sous 15 jours.')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Enregistrer' }));

    expect(post).toHaveBeenCalledWith('/api/v1/payment-terms', {
      body: { label: '15 jours', days: 15, endOfMonth: false, isDefault: false },
    });
  });

  it('renomme la condition par défaut sans perdre son rôle par défaut (case verrouillée)', async () => {
    patch.mockResolvedValueOnce(apiOk({ ...terms[0], label: 'Au comptant' }));
    const { user } = await setup();

    await user.click(screen.getByRole('button', { name: 'Actions pour « Comptant »' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Modifier' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByLabelText('Proposer par défaut aux nouveaux clients')).toBeDisabled();
    await user.clear(within(dialog).getByLabelText('Libellé'));
    await user.type(within(dialog).getByLabelText('Libellé'), 'Au comptant');
    await user.click(within(dialog).getByRole('button', { name: 'Enregistrer' }));

    expect(patch).toHaveBeenCalledWith('/api/v1/payment-terms/{id}', {
      params: { path: { id: 't0' } },
      body: { label: 'Au comptant', days: 0, endOfMonth: false, isDefault: true },
    });
  });
});
