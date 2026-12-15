// @vitest-environment jsdom
import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiOk, renderApp } from '@/test/render-app';
import InvitationPage from './InvitationPage';

const { get } = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('@/shared/api/client', () => ({ api: { GET: get, POST: vi.fn(), PATCH: vi.fn(), DELETE: vi.fn() } }));

const info = { fullName: 'Lova', companyName: 'Entreprise Test', expiresAt: '2026-10-21T18:37:00Z' };

describe('InvitationPage', () => {
  beforeEach(() => {
    get.mockReset();
    get.mockResolvedValue(apiOk(info));
  });

  it('lit le jeton du lien envoyé par l’API (/invitation?token=…)', async () => {
    renderApp(<InvitationPage />, { path: '/invitation', url: '/invitation?token=abc123' });

    expect(await screen.findByText('Bienvenue, Lova')).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith('/api/v1/auth/invitations/{token}', {
      params: { path: { token: 'abc123' } },
      signal: expect.any(AbortSignal) as AbortSignal,
    });
  });

  it('accepte aussi le jeton dans le chemin (/invitation/:token)', async () => {
    renderApp(<InvitationPage />, { path: '/invitation/:token', url: '/invitation/xyz789' });

    expect(await screen.findByText('Bienvenue, Lova')).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith('/api/v1/auth/invitations/{token}', {
      params: { path: { token: 'xyz789' } },
      signal: expect.any(AbortSignal) as AbortSignal,
    });
  });

  it('affiche « lien plus valable » sans appeler l’API quand le jeton manque', async () => {
    renderApp(<InvitationPage />, { path: '/invitation', url: '/invitation' });

    expect(await screen.findByRole('link', { name: 'Retour à la connexion' })).toBeInTheDocument();
    expect(get).not.toHaveBeenCalled();
  });
});
