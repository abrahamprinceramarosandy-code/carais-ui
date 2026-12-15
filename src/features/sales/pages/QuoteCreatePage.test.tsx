// @vitest-environment jsdom
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiError, apiOk, renderApp } from '@/test/render-app';
import QuoteCreatePage from './QuoteCreatePage';

const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/shared/api/client', () => ({ api: { GET: get, POST: post, PATCH: vi.fn(), DELETE: vi.fn() } }));

const customer = {
  id: 'c1',
  type: 'COMPANY',
  name: 'Épicerie Soa',
  phone: '+261341234567',
  city: 'Antananarivo',
  isActive: true,
  balance: 0,
  overdueAmount: 0,
  salesRep: null,
  contacts: [],
  creditStatus: 'NONE',
  createdAt: '2026-10-01T00:00:00Z',
  updatedAt: '2026-10-01T00:00:00Z',
};
const cement = {
  id: 'p-cim',
  reference: 'CIM50',
  name: 'Ciment 50 kg',
  unit: { id: 'u-sac', name: 'Sac' },
  salePrice: 36000,
  purchasePrice: 30000,
  vatRate: null,
  stockQuantity: 2,
  stockStatus: 'LOW',
  alertThreshold: 5,
  stockValue: 60000,
  isActive: true,
  createdAt: '2026-10-01T00:00:00Z',
  updatedAt: '2026-10-01T00:00:00Z',
};

async function setup(url = '/ventes/devis/nouveau?client=c1') {
  get.mockImplementation((path: string) => {
    if (path === '/api/v1/customers/{id}') return Promise.resolve(apiOk(customer));
    if (path === '/api/v1/customers')
      return Promise.resolve(apiOk({ items: [customer], total: 1, page: 1, pageSize: 8 }));
    if (path === '/api/v1/customers/sales-reps') return Promise.resolve(apiOk([]));
    if (path === '/api/v1/products')
      return Promise.resolve(apiOk({ items: [cement], total: 1, page: 1, pageSize: 8 }));
    return Promise.reject(new Error(`GET inattendu : ${path}`));
  });
  const view = renderApp(<QuoteCreatePage />, {
    path: '/ventes/devis/nouveau',
    url,
    extraRoutes: [{ path: '/ventes/devis/:id', element: <p>Fiche du devis</p> }],
  });
  await screen.findByRole('button', { name: 'Enregistrer le devis' });
  if (url.includes('client=')) await screen.findByText('Épicerie Soa');
  return view;
}

async function addCement(user: Awaited<ReturnType<typeof setup>>['user']) {
  await user.click(screen.getByRole('button', { name: 'Ajouter un article' }));
  const dialog = await screen.findByRole('dialog', { name: 'Ajouter un article' });
  await user.click(await within(dialog).findByRole('button', { name: /^Ajouter Ciment 50 kg/ }));
}

describe('QuoteCreatePage', () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
  });

  it('préremplit le client venu de sa fiche et exige au moins un article', async () => {
    const { user } = await setup();

    expect(screen.getByText('Épicerie Soa')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Enregistrer le devis' }));

    expect(await screen.findByText('Ajoutez au moins un article.')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('ajoute un article, prévient du stock insuffisant et calcule l’aperçu', async () => {
    const { user } = await setup();
    await addCement(user);

    expect(screen.getByLabelText('Désignation')).toHaveValue('Ciment 50 kg');
    const quantity = screen.getByLabelText('Quantité');
    await user.clear(quantity);
    await user.type(quantity, '3');

    expect(screen.getByText(/Stock insuffisant/)).toBeInTheDocument();
    const totals = screen.getAllByText('108 000 Ar');
    expect(totals.length).toBeGreaterThan(0);
    expect(screen.getByText(/Cent huit mille ariary/)).toBeInTheDocument();
  });

  it('envoie le devis puis ouvre sa fiche', async () => {
    post.mockResolvedValueOnce(apiOk({ id: 'q-new', number: 'D-0007' }, 201));
    const { user, router } = await setup();
    await addCement(user);
    await user.selectOptions(screen.getByLabelText('Type de remise'), 'PERCENT');
    await user.type(screen.getByLabelText('Remise'), '10');
    await user.click(screen.getByRole('button', { name: 'Enregistrer le devis' }));

    expect(post).toHaveBeenCalledWith('/api/v1/quotes', {
      body: expect.objectContaining({
        customerId: 'c1',
        lines: [
          {
            productId: 'p-cim',
            description: 'Ciment 50 kg',
            quantity: 1,
            unitLabel: 'Sac',
            unitPrice: 36000,
            discountType: 'PERCENT',
            discountValue: 10,
          },
        ],
      }) as object,
    });
    expect(await screen.findByText('Fiche du devis')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/ventes/devis/q-new');
  });

  it('refuse une remise en montant supérieure à la ligne', async () => {
    const { user } = await setup();
    await addCement(user);
    await user.selectOptions(screen.getByLabelText('Type de remise'), 'AMOUNT');
    await user.type(screen.getByLabelText('Remise'), '50000');
    await user.click(screen.getByRole('button', { name: 'Enregistrer le devis' }));

    expect(await screen.findByText('La remise dépasse le montant de la ligne.')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('reporte une erreur 422 de l’API sur la ligne concernée', async () => {
    post.mockResolvedValueOnce(
      apiError(422, {
        message: 'Certains champs sont invalides.',
        errors: { 'lines.0.quantity': ['La quantité doit être positive.'] },
      }),
    );
    const { user } = await setup();
    await addCement(user);
    await user.click(screen.getByRole('button', { name: 'Enregistrer le devis' }));

    expect(await screen.findByText('La quantité doit être positive.')).toBeInTheDocument();
    expect(screen.getByLabelText('Quantité')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByText('Certains champs sont invalides.')).not.toBeInTheDocument();
  });

  it('sans client dans l’URL, propose la recherche de client', async () => {
    const { user } = await setup('/ventes/devis/nouveau');
    await user.click(await screen.findByRole('button', { name: 'Choisir Épicerie Soa' }));

    expect(screen.getByRole('button', { name: 'Changer' })).toBeInTheDocument();
  });

  it('vide la remise quand on change de type (10 % ne devient pas 10 Ar)', async () => {
    const { user } = await setup();
    await addCement(user);
    await user.selectOptions(screen.getByLabelText('Type de remise'), 'PERCENT');
    await user.type(screen.getByLabelText('Remise'), '10');
    await user.selectOptions(screen.getByLabelText('Type de remise'), 'AMOUNT');

    expect(screen.getByLabelText('Remise')).toHaveValue('');
  });

  it('n’envoie qu’un devis même en cas de double clic', async () => {
    post.mockImplementation(() => new Promise(() => undefined));
    const { user } = await setup();
    await addCement(user);
    const submit = screen.getByRole('button', { name: 'Enregistrer le devis' });
    await user.dblClick(submit);

    expect(post).toHaveBeenCalledTimes(1);
    expect(submit).toBeDisabled();
  });

  it('un lien « ?client= » vide ouvre la recherche de client (pas de chargement sans fin)', async () => {
    await setup('/ventes/devis/nouveau?client=');

    expect(await screen.findByRole('button', { name: 'Choisir Épicerie Soa' })).toBeInTheDocument();
  });
  it('crée un client sans quitter l’éditeur et le choisit', async () => {
    const created = { ...customer, id: 'c2', name: 'Quincaillerie Rabe', phone: '+261331234567', city: null };
    post.mockResolvedValueOnce(apiOk(created, 201));
    const { user } = await setup('/ventes/devis/nouveau');

    await user.click(screen.getByRole('button', { name: 'Créer un client' }));
    const dialog = await screen.findByRole('dialog', { name: 'Nouveau client' });
    await user.type(within(dialog).getByLabelText('Nom du client'), 'Quincaillerie Rabe');
    await user.type(within(dialog).getByLabelText('Téléphone'), '033 12 345 67');
    await user.click(within(dialog).getByRole('button', { name: 'Créer et choisir' }));

    expect(post).toHaveBeenCalledWith('/api/v1/customers', {
      body: {
        type: 'COMPANY',
        name: 'Quincaillerie Rabe',
        phone: '033 12 345 67',
        city: null,
        confirmDuplicate: false,
      },
    });
    expect(await screen.findByText('Quincaillerie Rabe')).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'Nouveau client' })).not.toBeInTheDocument();
  });

  it('client semblable (409) : propose de choisir le client existant', async () => {
    post.mockResolvedValueOnce(
      apiError(409, {
        message: 'Un client semblable existe déjà.',
        duplicates: [{ id: 'c1', name: 'Épicerie Soa', phone: '+261341234567' }],
      }),
    );
    const { user } = await setup('/ventes/devis/nouveau');

    await user.click(screen.getByRole('button', { name: 'Créer un client' }));
    const dialog = await screen.findByRole('dialog', { name: 'Nouveau client' });
    await user.type(within(dialog).getByLabelText('Nom du client'), 'Epicerie Soa');
    await user.type(within(dialog).getByLabelText('Téléphone'), '034 12 345 67');
    await user.click(within(dialog).getByRole('button', { name: 'Créer et choisir' }));
    await user.click(await within(dialog).findByRole('button', { name: 'Choisir « Épicerie Soa »' }));

    expect(post).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole('button', { name: 'Changer' })).toBeInTheDocument();
    expect(screen.getByText('Épicerie Soa')).toBeInTheDocument();
  });

  it('le gestionnaire ne peut pas créer de client depuis l’éditeur', async () => {
    get.mockImplementation((path: string) => {
      if (path === '/api/v1/customers')
        return Promise.resolve(apiOk({ items: [customer], total: 1, page: 1, pageSize: 8 }));
      if (path === '/api/v1/customers/sales-reps') return Promise.resolve(apiOk([]));
      return Promise.reject(new Error(`GET inattendu : ${path}`));
    });
    renderApp(<QuoteCreatePage />, {
      path: '/ventes/devis/nouveau',
      url: '/ventes/devis/nouveau',
      role: 'MANAGER',
    });

    await screen.findByRole('button', { name: 'Choisir Épicerie Soa' });
    expect(screen.queryByRole('button', { name: 'Créer un client' })).not.toBeInTheDocument();
  });
});
