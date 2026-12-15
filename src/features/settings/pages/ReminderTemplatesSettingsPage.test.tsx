// @vitest-environment jsdom
import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiOk, renderApp } from '@/test/render-app';
import ReminderTemplatesSettingsPage from './ReminderTemplatesSettingsPage';

const { get, post, patch, del } = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
  del: vi.fn(),
}));
vi.mock('@/shared/api/client', () => ({ api: { GET: get, POST: post, PATCH: patch, DELETE: del } }));

const templates = [
  {
    id: 't1',
    name: 'Rappel aimable',
    body: 'Bonjour {client}, la facture {numéro} reste due.',
    minDaysOverdue: 1,
    position: 1,
    isActive: true,
    usageCount: 4,
  },
  {
    id: 't2',
    name: 'Dernier avis',
    body: 'Dernier avis pour {numéro}.',
    minDaysOverdue: 60,
    position: 2,
    isActive: false,
    usageCount: 0,
  },
];

async function setup() {
  get.mockImplementation((path: string) => {
    if (path === '/api/v1/reminder-templates') return Promise.resolve(apiOk(templates));
    return Promise.reject(new Error(`GET inattendu : ${path}`));
  });
  const view = renderApp(<ReminderTemplatesSettingsPage />, {
    path: '/parametres/relances',
    url: '/parametres/relances',
  });
  await screen.findByText('Rappel aimable');
  return view;
}

describe('ReminderTemplatesSettingsPage', () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
    patch.mockReset();
    del.mockReset();
  });

  it('décrit chaque modèle : seuil de retard, usage, désactivé', async () => {
    await setup();
    expect(screen.getByText(/Proposé à partir de 1 jour de retard · Utilisé 4 fois/)).toBeInTheDocument();
    expect(screen.getByText(/Proposé à partir de 60 jours de retard · Jamais utilisé/)).toBeInTheDocument();
    expect(screen.getByText('Désactivé')).toBeInTheDocument();
  });

  it('crée un modèle : variable insérée par bouton, variable inconnue refusée avant l’envoi', async () => {
    post.mockResolvedValueOnce(apiOk({ ...templates[0], id: 't3' }, 201));
    const { user } = await setup();

    await user.click(screen.getByRole('button', { name: 'Nouveau modèle' }));
    await user.click(await screen.findByLabelText('Nom du modèle'));
    await user.paste('Deuxième rappel');
    await user.clear(screen.getByLabelText('Proposé à partir de (jours de retard)'));
    await user.type(screen.getByLabelText('Proposé à partir de (jours de retard)'), '15');
    const body = screen.getByLabelText('Message');
    await user.click(body);
    await user.paste('Bonjour {prénom}');
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByText(/Information inconnue : \{prénom\}/)).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();

    await user.clear(body);
    await user.click(body);
    await user.paste('Bonjour ');
    await user.click(screen.getByRole('button', { name: 'Insérer Client' }));
    expect(body).toHaveValue('Bonjour {client}');
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(post).toHaveBeenCalledWith('/api/v1/reminder-templates', {
      body: { name: 'Deuxième rappel', body: 'Bonjour {client}', minDaysOverdue: 15, isActive: true },
    });
  });

  it('réactive un modèle désactivé', async () => {
    patch.mockResolvedValueOnce(apiOk({ ...templates[1], isActive: true }));
    const { user } = await setup();

    await user.click(screen.getByRole('button', { name: 'Actions sur le modèle Dernier avis' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Réactiver' }));
    expect(patch).toHaveBeenCalledWith('/api/v1/reminder-templates/{id}', {
      params: { path: { id: 't2' } },
      body: { isActive: true },
    });
  });

  it('supprime un modèle après confirmation', async () => {
    del.mockResolvedValueOnce({
      data: undefined,
      error: undefined,
      response: new Response(null, { status: 204 }),
    });
    const { user } = await setup();

    await user.click(screen.getByRole('button', { name: 'Actions sur le modèle Rappel aimable' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Supprimer' }));
    expect(del).not.toHaveBeenCalled();
    await user.click(await screen.findByRole('button', { name: 'Supprimer le modèle' }));
    expect(del).toHaveBeenCalledWith('/api/v1/reminder-templates/{id}', { params: { path: { id: 't1' } } });
  });
});
