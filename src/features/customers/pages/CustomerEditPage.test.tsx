// @vitest-environment jsdom
import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Role } from '@/shared/auth/types';
import { apiOk, renderApp } from '@/test/render-app';
import CustomerEditPage from './CustomerEditPage';

const { get, patch } = vi.hoisted(() => ({ get: vi.fn(), patch: vi.fn() }));
vi.mock('@/shared/api/client', () => ({ api: { GET: get, POST: vi.fn(), PATCH: patch, DELETE: vi.fn() } }));

const customer = {
  id: 'c1',
  type: 'COMPANY',
  name: 'Épicerie Soa',
  phone: '+261341234567',
  email: null,
  city: null,
  // Commercial désactivé : absent de la liste des commerciaux, son nom vient de la fiche
  salesRep: { id: 'u9', fullName: 'Toky Ancien' },
  isActive: true,
  balance: 0,
  overdueAmount: 0,
  address: null,
  nif: null,
  stat: null,
  paymentTerm: null,
  creditLimit: null,
  creditStatus: 'NONE',
  notes: null,
  contacts: [],
  createdAt: '2026-10-16T04:46:34.820Z',
  updatedAt: '2026-10-16T04:46:34.820Z',
};

async function setup(role: Role) {
  get.mockImplementation((path: string) => {
    if (path === '/api/v1/customers/{id}') return Promise.resolve(apiOk(customer));
    if (path === '/api/v1/customers/sales-reps') {
      return Promise.resolve(apiOk([{ id: 'u2', fullName: 'Hery Commercial' }]));
    }
    if (path === '/api/v1/payment-terms') return Promise.resolve(apiOk([]));
    return Promise.reject(new Error(`GET inattendu : ${path}`));
  });
  patch.mockResolvedValue(apiOk(customer));
  const view = renderApp(<CustomerEditPage />, {
    path: '/clients/:id/modifier',
    url: '/clients/c1/modifier',
    role,
    extraRoutes: [{ path: '/clients/:id', element: <p>Fiche ouverte</p> }],
  });
  await screen.findByRole('button', { name: 'Enregistrer' });
  return view;
}

describe('CustomerEditPage : commercial responsable', () => {
  beforeEach(() => {
    get.mockReset();
    patch.mockReset();
  });

  it('commercial : lecture seule avec le nom de la fiche, non envoyé à l’API', async () => {
    const { user } = await setup('SALES');
    const field = screen.getByRole('textbox', { name: 'Commercial responsable' });
    expect(field).toHaveAttribute('readonly');
    expect(field).toHaveValue('Toky Ancien');

    await user.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByText('Fiche ouverte')).toBeInTheDocument();
    expect(patch).toHaveBeenCalledWith('/api/v1/customers/{id}', {
      params: { path: { id: 'c1' } },
      body: expect.not.objectContaining({ salesRepId: expect.anything() as unknown }) as object,
    });
  });

  it('administrateur : liste des commerciaux, envoyée à l’API', async () => {
    const { user } = await setup('ADMIN');
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Commercial responsable' }),
      'Hery Commercial',
    );
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByText('Fiche ouverte')).toBeInTheDocument();
    expect(patch).toHaveBeenCalledWith('/api/v1/customers/{id}', {
      params: { path: { id: 'c1' } },
      body: expect.objectContaining({ salesRepId: 'u2' }) as object,
    });
  });
});
