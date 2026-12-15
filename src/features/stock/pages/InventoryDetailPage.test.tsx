// @vitest-environment jsdom
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Role } from '@/shared/auth/types';
import { apiOk, renderApp } from '@/test/render-app';
import type { InventoryLine } from '../api/types';
import InventoryDetailPage from './InventoryDetailPage';

const { get, patch, post } = vi.hoisted(() => ({ get: vi.fn(), patch: vi.fn(), post: vi.fn() }));
vi.mock('@/shared/api/client', () => ({ api: { GET: get, PATCH: patch, POST: post, DELETE: vi.fn() } }));

function line(id: string, name: string, theoretical: number, counted: number | null = null): InventoryLine {
  return {
    id,
    productId: `p-${id}`,
    reference: `REF-${id}`,
    allowDecimals: true,
    name,
    unit: 'Sac',
    theoreticalQuantity: theoretical,
    countedQuantity: counted,
    difference: counted === null ? null : counted - theoretical,
    reason: null,
    countedAt: counted === null ? null : '2026-10-18T07:00:00Z',
  };
}

function inventory(lines: InventoryLine[], status = 'IN_PROGRESS') {
  return {
    id: 'inv1',
    number: 'INV-0002',
    status,
    category: null,
    notes: null,
    lineCount: lines.length,
    countedCount: lines.filter((l) => l.countedQuantity !== null).length,
    createdAt: '2026-10-18T06:00:00Z',
    validatedAt: status === 'VALIDATED' ? '2026-10-18T08:00:00Z' : null,
    lines,
  };
}

function setup(lines: InventoryLine[], role: Role = 'ADMIN', status = 'IN_PROGRESS') {
  get.mockImplementation((path: string) => {
    if (path === '/api/v1/inventories/{id}') return Promise.resolve(apiOk(inventory(lines, status)));
    return Promise.reject(new Error(`GET inattendu : ${path}`));
  });
  return renderApp(<InventoryDetailPage />, {
    path: '/stock/inventaires/:id',
    url: '/stock/inventaires/inv1',
    role,
  });
}

describe('InventoryDetailPage', () => {
  beforeEach(() => {
    get.mockReset();
    patch.mockReset();
    post.mockReset();
  });

  it('enregistre aussitôt un comptage juste', async () => {
    patch.mockResolvedValueOnce(apiOk(line('a', 'Ciment 50 kg', 6, 6)));
    const { user } = setup([line('a', 'Ciment 50 kg', 6), line('b', 'Brouette', 12)]);

    const input = await screen.findByLabelText('Quantité comptée pour Ciment 50 kg');
    await user.type(input, '6{Enter}');

    expect(patch).toHaveBeenCalledWith('/api/v1/inventories/{id}/lines/{lineId}', {
      params: { path: { id: 'inv1', lineId: 'a' } },
      body: { countedQuantity: 6 },
    });
    // Entrée passe au produit suivant
    expect(screen.getByLabelText('Quantité comptée pour Brouette')).toHaveFocus();
  });

  it('enregistre aussitôt un écart sans motif, puis le motif choisi (motif exigé à la validation)', async () => {
    // Le serveur simulé garde la ligne enregistrée (la fiche est relue après chaque comptage)
    let saved = line('a', 'Ciment 50 kg', 6);
    patch.mockImplementation(
      (_path: string, { body }: { body: { countedQuantity: number; reason?: string } }) => {
        saved = { ...line('a', 'Ciment 50 kg', 6, body.countedQuantity), reason: body.reason ?? null };
        return Promise.resolve(apiOk(saved));
      },
    );
    const { user } = setup([saved]);
    get.mockImplementation(() => Promise.resolve(apiOk(inventory([saved]))));

    await user.type(await screen.findByLabelText('Quantité comptée pour Ciment 50 kg'), '4');
    await user.tab();

    expect(patch).toHaveBeenCalledWith('/api/v1/inventories/{id}/lines/{lineId}', {
      params: { path: { id: 'inv1', lineId: 'a' } },
      body: { countedQuantity: 4 },
    });
    expect(
      await screen.findByText('Comptage enregistré. Motif à indiquer avant la validation.'),
    ).toBeInTheDocument();
    expect(screen.getAllByText('−2 Sac').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Valider l’inventaire' })).toBeDisabled();
    expect(screen.getByText(/Indiquez le motif de l’écart restant/)).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Motif'), 'Perte ou vol');
    expect(patch).toHaveBeenLastCalledWith('/api/v1/inventories/{id}/lines/{lineId}', {
      params: { path: { id: 'inv1', lineId: 'a' } },
      body: { countedQuantity: 4, reason: 'Perte ou vol' },
    });
    expect(await screen.findByRole('button', { name: 'Valider l’inventaire' })).toBeEnabled();
  });

  it('unité entière : refuse une quantité à virgule avant l’envoi', async () => {
    const { user } = setup([{ ...line('a', 'Ciment 50 kg', 6), allowDecimals: false }]);

    const input = await screen.findByLabelText('Quantité comptée pour Ciment 50 kg');
    expect(input).toHaveAttribute('inputmode', 'numeric');
    await user.type(input, '4,5');
    await user.tab();

    expect(patch).not.toHaveBeenCalled();
    expect(
      screen.getByText('Quantité entière attendue : l’unité « Sac » ne se fractionne pas.'),
    ).toBeInTheDocument();
  });

  it('bloque la validation tant qu’il reste des produits à compter', async () => {
    setup([line('a', 'Ciment 50 kg', 6, 6), line('b', 'Brouette', 12)]);
    expect(await screen.findByRole('button', { name: 'Valider l’inventaire' })).toBeDisabled();
    expect(screen.getByText('1 produit compté sur 2')).toBeInTheDocument();
  });

  it('valide un inventaire complet après confirmation (administrateur)', async () => {
    post.mockResolvedValueOnce(
      apiOk({
        ...inventory([line('a', 'Ciment 50 kg', 6, 6)]),
        status: 'VALIDATED',
        validatedAt: '2026-10-18T08:00:00Z',
      }),
    );
    const { user } = setup([line('a', 'Ciment 50 kg', 6, 6)]);

    await user.click(await screen.findByRole('button', { name: 'Valider l’inventaire' }));
    const dialog = await screen.findByRole('dialog', { name: /^Valider l’inventaire/ });
    expect(within(dialog).getByText(/Aucun écart/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Valider et corriger le stock' }));

    expect(post).toHaveBeenCalledWith('/api/v1/inventories/{id}/validate', {
      params: { path: { id: 'inv1' } },
    });
    expect(
      await screen.findByText('Inventaire validé : le stock a été corrigé selon ces comptages.'),
    ).toBeInTheDocument();
  });

  it('annule un inventaire avec un motif obligatoire (administrateur)', async () => {
    post.mockResolvedValueOnce(
      apiOk({
        ...inventory([line('a', 'Ciment 50 kg', 6)], 'CANCELLED'),
        cancelReason: 'Comptage à refaire',
      }),
    );
    const { user } = setup([line('a', 'Ciment 50 kg', 6)]);

    await user.click(await screen.findByRole('button', { name: 'Annuler l’inventaire' }));
    const dialog = await screen.findByRole('dialog', { name: /^Annuler cet inventaire/ });
    const confirm = within(dialog).getByRole('button', { name: 'Annuler l’inventaire' });
    await user.click(confirm);
    expect(within(dialog).getByText('Indiquez le motif.')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();

    await user.type(within(dialog).getByLabelText('Motif'), '  Comptage à refaire ');
    await user.click(confirm);

    expect(post).toHaveBeenCalledWith('/api/v1/inventories/{id}/cancel', {
      params: { path: { id: 'inv1' } },
      body: { reason: 'Comptage à refaire' },
    });
    expect(await screen.findByText(/Motif : Comptage à refaire/)).toBeInTheDocument();
  });

  it('magasinier : compte mais ne valide ni n’annule', async () => {
    setup([line('a', 'Ciment 50 kg', 6)], 'WAREHOUSE');
    expect(await screen.findByLabelText('Quantité comptée pour Ciment 50 kg')).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Valider l’inventaire' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Annuler l’inventaire' })).not.toBeInTheDocument();
    expect(screen.getByText(/La validation est faite par l’administrateur/)).toBeInTheDocument();
  });

  it('commercial : consultation seule, sans champ de saisie', async () => {
    setup([line('a', 'Ciment 50 kg', 6)], 'SALES');
    expect(await screen.findByText('Non compté')).toBeInTheDocument();
    expect(screen.queryByLabelText('Quantité comptée pour Ciment 50 kg')).not.toBeInTheDocument();
  });

  it('inventaire validé : quantités et motifs en lecture seule', async () => {
    setup(
      [{ ...line('a', 'Ciment 50 kg', 6, 4), reason: 'Perte ou vol' }, line('b', 'Brouette', 2, 2)],
      'ADMIN',
      'VALIDATED',
    );
    expect(await screen.findByText(/le stock a été corrigé/)).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(screen.getByText('Perte ou vol')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Valider l’inventaire' })).not.toBeInTheDocument();
  });
});
