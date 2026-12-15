// @vitest-environment jsdom
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sessionKey } from '@/shared/auth/session';
import { apiError, apiOk, makeUser, renderApp } from '@/test/render-app';
import ProfilePage from './ProfilePage';

const { post, patch } = vi.hoisted(() => ({ post: vi.fn(), patch: vi.fn() }));
vi.mock('@/shared/api/client', () => ({ api: { GET: vi.fn(), POST: post, PATCH: patch, DELETE: vi.fn() } }));

function setup(role: 'ADMIN' | 'SALES' = 'SALES') {
  return renderApp(<ProfilePage />, { path: '/profil', url: '/profil', role });
}

describe('ProfilePage', () => {
  beforeEach(() => {
    post.mockReset();
    patch.mockReset();
  });

  it('affiche le téléphone et propose d’ajouter un e-mail', () => {
    setup();

    expect(screen.getByLabelText('Nom complet')).toHaveValue('Admin Demo');
    expect(screen.getByText('+261 34 00 000 01')).toBeInTheDocument();
    expect(screen.getByText('Commercial')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Changer de numéro de téléphone' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ajouter une adresse e-mail' })).toBeInTheDocument();
  });

  it('change le téléphone : mot de passe, code reçu sur le nouveau numéro, session mise à jour', async () => {
    post
      .mockResolvedValueOnce(apiOk({ challengeId: 'ch-1', channel: 'sms', destination: '+261 ••• •• 567' }))
      .mockResolvedValueOnce(apiOk({ ...makeUser('SALES'), phone: '+261331234567' }));
    const { user, queryClient } = setup();

    await user.click(screen.getByRole('button', { name: 'Changer de numéro de téléphone' }));
    const dialog = await screen.findByRole('dialog', { name: 'Changer de numéro de téléphone' });
    await user.type(within(dialog).getByLabelText('Nouveau numéro de téléphone'), '033 12 345 67');
    await user.type(within(dialog).getByLabelText('Mot de passe actuel'), 'Secret-2026');
    await user.click(within(dialog).getByRole('button', { name: 'Recevoir un code' }));

    expect(post).toHaveBeenNthCalledWith(1, '/api/v1/auth/me/contact-change', {
      body: { field: 'phone', value: '033 12 345 67', currentPassword: 'Secret-2026', country: 'MG' },
    });
    expect(await within(dialog).findByText(/envoyé par SMS au \+261 ••• •• 567/)).toBeInTheDocument();
    await user.type(within(dialog).getByLabelText('Code de vérification'), '123 456');
    await user.click(within(dialog).getByRole('button', { name: 'Valider le changement' }));

    expect(post).toHaveBeenNthCalledWith(2, '/api/v1/auth/me/contact-change/verify', {
      body: { challengeId: 'ch-1', code: '123456' },
    });
    await vi.waitFor(() => {
      expect(queryClient.getQueryData(sessionKey)).toEqual({
        user: expect.objectContaining({ phone: '+261331234567' }) as object,
      });
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('vérifie l’e-mail avant l’envoi et place un code faux sous son champ', async () => {
    post
      .mockResolvedValueOnce(
        apiOk({ challengeId: 'ch-2', channel: 'email', destination: 't••••@exemple.mg' }),
      )
      .mockResolvedValueOnce(apiError(401, { message: 'Code incorrect ou expiré.' }));
    const { user } = setup();

    await user.click(screen.getByRole('button', { name: 'Ajouter une adresse e-mail' }));
    const dialog = await screen.findByRole('dialog', { name: 'Ajouter une adresse e-mail' });
    await user.type(within(dialog).getByLabelText('Nouvelle adresse e-mail'), 'toky@exemple');
    await user.type(within(dialog).getByLabelText('Mot de passe actuel'), 'Secret-2026');
    await user.click(within(dialog).getByRole('button', { name: 'Recevoir un code' }));
    expect(await within(dialog).findByText('Adresse e-mail invalide.')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();

    await user.type(within(dialog).getByLabelText('Nouvelle adresse e-mail'), '.mg');
    await user.click(within(dialog).getByRole('button', { name: 'Recevoir un code' }));
    await user.type(await within(dialog).findByLabelText('Code de vérification'), '000000');
    await user.click(within(dialog).getByRole('button', { name: 'Valider le changement' }));

    expect(await within(dialog).findByText('Code incorrect ou expiré.')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('enregistre le nom et met la session à jour, sans choix du délai d’inactivité', async () => {
    patch.mockResolvedValueOnce(apiOk({ ...makeUser('SALES'), fullName: 'Toky Rabe' }));
    const { user, queryClient } = setup();

    // Délai fixé à 30 minutes (cahier §5.2) : pas de choix dans le profil
    expect(screen.queryByLabelText('Déconnexion automatique')).not.toBeInTheDocument();
    expect(
      screen.getByText('Par sécurité, vous êtes déconnecté après 30 minutes sans activité.'),
    ).toBeInTheDocument();
    await user.clear(screen.getByLabelText('Nom complet'));
    await user.type(screen.getByLabelText('Nom complet'), 'Toky Rabe');
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }));

    expect(patch).toHaveBeenCalledWith('/api/v1/auth/me', { body: { fullName: 'Toky Rabe' } });
    expect(queryClient.getQueryData(sessionKey)).toEqual({
      user: expect.objectContaining({ fullName: 'Toky Rabe' }) as object,
    });
  });

  it('signale un mot de passe actuel incorrect sur son champ', async () => {
    post.mockResolvedValueOnce(
      apiError(422, {
        message: 'Mot de passe actuel incorrect.',
        errors: { currentPassword: ['Mot de passe actuel incorrect.'] },
      }),
    );
    const { user } = setup();

    await user.type(screen.getByLabelText('Mot de passe actuel'), 'faux-mot-de-passe');
    await user.type(screen.getByLabelText('Nouveau mot de passe'), 'Nouveau2026!');
    await user.type(screen.getByLabelText('Confirmer le nouveau mot de passe'), 'Nouveau2026!');
    await user.click(screen.getByRole('button', { name: 'Changer le mot de passe' }));

    expect(post).toHaveBeenCalledWith('/api/v1/auth/me/password', {
      body: { currentPassword: 'faux-mot-de-passe', newPassword: 'Nouveau2026!' },
    });
    expect(await screen.findByText('Mot de passe actuel incorrect.')).toBeInTheDocument();
    expect(screen.getAllByText('Mot de passe actuel incorrect.')).toHaveLength(1);
  });

  it('vérifie la confirmation du nouveau mot de passe avant l’envoi', async () => {
    const { user } = setup();

    await user.type(screen.getByLabelText('Mot de passe actuel'), 'Actuel-2026!');
    await user.type(screen.getByLabelText('Nouveau mot de passe'), 'Nouveau2026!');
    await user.type(screen.getByLabelText('Confirmer le nouveau mot de passe'), 'Autre2026!');
    await user.click(screen.getByRole('button', { name: 'Changer le mot de passe' }));

    expect(await screen.findByText('Les deux mots de passe ne correspondent pas.')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('déconnecte de tous les appareils après confirmation', async () => {
    post.mockResolvedValueOnce({ response: new Response(null, { status: 204 }) });
    const { user, queryClient } = setup();

    await user.click(screen.getByRole('button', { name: 'Se déconnecter de tous les appareils' }));
    const dialog = await screen.findByRole('dialog', { name: 'Se déconnecter de tous les appareils ?' });
    await user.click(within(dialog).getByRole('button', { name: 'Tout déconnecter' }));

    expect(post).toHaveBeenCalledWith('/api/v1/auth/logout-all');
    expect(queryClient.getQueryData(sessionKey)).toEqual({ user: null, reason: 'logoutAll' });
  });
});
