// @vitest-environment jsdom
import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Role } from '@/shared/auth/types';
import { apiError, apiOk, renderApp } from '@/test/render-app';
import CustomerCreatePage from './CustomerCreatePage';

const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/shared/api/client', () => ({ api: { GET: get, POST: post, PATCH: vi.fn(), DELETE: vi.fn() } }));

const created = {
  id: 'c-new',
  type: 'COMPANY',
  name: 'Épicerie Soa',
  phone: '+261341234567',
  isActive: true,
  balance: 0,
  overdueAmount: 0,
  creditStatus: 'NONE',
  contacts: [],
  createdAt: '2026-10-17T08:00:00Z',
  updatedAt: '2026-10-17T08:00:00Z',
};

/** Rend la page et attend le formulaire (affiché une fois les listes de choix chargées). */
async function setup(role: Role = 'ADMIN') {
  get.mockImplementation((path: string) => {
    if (path === '/api/v1/customers/sales-reps') {
      return Promise.resolve(apiOk([{ id: 'u2', fullName: 'Hery Commercial' }]));
    }
    if (path === '/api/v1/payment-terms') return Promise.resolve(apiOk([]));
    return Promise.reject(new Error(`GET inattendu : ${path}`));
  });
  const view = renderApp(<CustomerCreatePage />, {
    path: '/clients/nouveau',
    url: '/clients/nouveau',
    role,
    extraRoutes: [{ path: '/clients/:id', element: <p>Fiche ouverte</p> }],
  });
  await screen.findByRole('button', { name: 'Créer le client' });
  return view;
}

describe('CustomerCreatePage', () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
  });

  it('valide le nom et le téléphone avant l’envoi', async () => {
    const { user } = await setup();
    await user.click(screen.getByRole('button', { name: 'Créer le client' }));

    expect(await screen.findByText('Saisissez le nom du client.')).toBeInTheDocument();
    expect(screen.getByText('Saisissez un numéro de téléphone.')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('affiche les doublons (409) puis crée quand même après confirmation', async () => {
    post
      .mockResolvedValueOnce(
        apiError(409, {
          message: 'Un client avec ce nom ou ce numéro existe déjà. Confirmez pour créer quand même.',
          duplicates: [{ id: 'c-old', name: 'Épicerie Soa', phone: '+261341234567' }],
        }),
      )
      .mockResolvedValueOnce(apiOk(created, 201));
    const { user, router } = await setup();

    await user.type(screen.getByLabelText('Nom ou raison sociale'), 'Épicerie Soa');
    await user.type(screen.getByLabelText('Téléphone'), '034 12 345 67');
    await user.click(screen.getByRole('button', { name: 'Créer le client' }));

    expect(await screen.findByText('Un client semblable existe déjà')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Voir la fiche/ })).toHaveAttribute('href', '/clients/c-old');
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenLastCalledWith('/api/v1/customers', {
      body: expect.objectContaining({
        name: 'Épicerie Soa',
        phone: '034 12 345 67',
        confirmDuplicate: false,
      }) as object,
    });

    await user.click(screen.getByRole('button', { name: 'Créer quand même' }));

    expect(post).toHaveBeenLastCalledWith('/api/v1/customers', {
      body: expect.objectContaining({ confirmDuplicate: true }) as object,
    });
    expect(await screen.findByText('Fiche ouverte')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/clients/c-new');
  });

  it('administrateur : choisit le commercial responsable', async () => {
    await setup('ADMIN');
    expect(screen.getByRole('combobox', { name: 'Commercial responsable' })).toBeEnabled();
  });

  it('commercial : le commercial responsable est en lecture seule et n’est pas envoyé', async () => {
    post.mockResolvedValueOnce(apiOk(created, 201));
    const { user } = await setup('SALES');

    const field = screen.getByRole('textbox', { name: 'Commercial responsable' });
    expect(field).toHaveAttribute('readonly');
    expect(field).toHaveValue('Admin Demo');
    expect(field).toHaveAccessibleDescription(
      'Seul l’administrateur peut confier ce client à un autre commercial.',
    );
    expect(screen.queryByRole('combobox', { name: 'Commercial responsable' })).not.toBeInTheDocument();

    await user.type(screen.getByLabelText('Nom ou raison sociale'), 'Épicerie Soa');
    await user.type(screen.getByLabelText('Téléphone'), '034 12 345 67');
    await user.click(screen.getByRole('button', { name: 'Créer le client' }));

    expect(await screen.findByText('Fiche ouverte')).toBeInTheDocument();
    expect(post).toHaveBeenCalledWith('/api/v1/customers', {
      body: expect.not.objectContaining({ salesRepId: expect.anything() as unknown }) as object,
    });
  });

  it('reporte les erreurs 422 de l’API sur les champs', async () => {
    post.mockResolvedValueOnce(
      apiError(422, {
        message: 'Certains champs sont invalides.',
        errors: { email: ['Adresse e-mail invalide.'] },
      }),
    );
    const { user } = await setup();

    await user.type(screen.getByLabelText('Nom ou raison sociale'), 'Garage Mendrika');
    await user.type(screen.getByLabelText('Téléphone'), '034 12 345 67');
    await user.click(screen.getByRole('button', { name: 'Créer le client' }));

    expect(await screen.findByText('Adresse e-mail invalide.')).toBeInTheDocument();
    expect(screen.getByLabelText('E-mail')).toHaveAttribute('aria-invalid', 'true');
  });
});
