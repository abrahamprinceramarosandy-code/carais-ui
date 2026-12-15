// @vitest-environment jsdom
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiError, apiOk, renderApp } from '@/test/render-app';
import CatalogSettingsPage from './CatalogSettingsPage';

const { get, post, patch, del } = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
  del: vi.fn(),
}));
vi.mock('@/shared/api/client', () => ({ api: { GET: get, POST: post, PATCH: patch, DELETE: del } }));

const units = [
  { id: 'u-piece', name: 'Pièce', productCount: 2, allowDecimals: false },
  { id: 'u-carton', name: 'Carton', productCount: 0, allowDecimals: false },
  { id: 'u-kg', name: 'Kg', productCount: 1, allowDecimals: true },
];

async function setup() {
  get.mockImplementation((path: string) => {
    if (path === '/api/v1/units') return Promise.resolve(apiOk(units));
    if (path === '/api/v1/product-categories') return Promise.resolve(apiOk([]));
    if (path === '/api/v1/company')
      return Promise.resolve(apiOk({ id: 'c1', name: 'Entreprise Test', dormantDays: 90 }));
    return Promise.reject(new Error(`GET inattendu : ${path}`));
  });
  const view = renderApp(<CatalogSettingsPage />, {
    path: '/parametres/categories-et-unites',
    url: '/parametres/categories-et-unites',
  });
  await screen.findByText('Pièce');
  return view;
}

describe('CatalogSettingsPage', () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
    patch.mockReset();
    del.mockReset();
  });

  it('affiche un état vide pour les catégories et le nombre de produits par unité', async () => {
    await setup();

    expect(screen.getByText('Aucune catégorie')).toBeInTheDocument();
    const meta = (name: string) => screen.getByText(name).nextElementSibling;
    expect(meta('Pièce')).toHaveTextContent('2 produits · quantités entières');
    expect(meta('Carton')).toHaveTextContent('0 produit · quantités entières');
    expect(meta('Kg')).toHaveTextContent('1 produit · quantités à virgule');
  });

  it('nouvelle unité : entière par défaut, « Quantités à virgule » activable', async () => {
    post.mockResolvedValueOnce(apiOk({ id: 'u-l', name: 'Litre', productCount: 0, allowDecimals: true }));
    const { user } = await setup();

    await user.click(screen.getByRole('button', { name: 'Ajouter une unité' }));
    const dialog = await screen.findByRole('dialog', { name: 'Nouvelle unité' });
    const toggle = within(dialog).getByRole('switch', { name: /Quantités à virgule/ });
    expect(toggle).not.toBeChecked();
    await user.type(within(dialog).getByLabelText('Nom de l’unité'), 'Litre');
    await user.click(toggle);
    await user.click(within(dialog).getByRole('button', { name: 'Enregistrer' }));

    expect(post).toHaveBeenCalledWith('/api/v1/units', { body: { name: 'Litre', allowDecimals: true } });
  });

  it('modifie une unité existante en gardant son réglage', async () => {
    patch.mockResolvedValueOnce(apiOk({ ...units[2], name: 'Kilogramme' }));
    const { user } = await setup();

    await user.click(screen.getByRole('button', { name: /^Modifier.+Kg/ }));
    const dialog = await screen.findByRole('dialog', { name: /^Modifier l.unité$/ });
    expect(within(dialog).getByRole('switch', { name: /Quantités à virgule/ })).toBeChecked();
    const name = within(dialog).getByLabelText('Nom de l’unité');
    await user.clear(name);
    await user.type(name, 'Kilogramme');
    await user.click(within(dialog).getByRole('button', { name: 'Enregistrer' }));

    expect(patch).toHaveBeenCalledWith('/api/v1/units/{id}', {
      params: { path: { id: 'u-kg' } },
      body: { name: 'Kilogramme', allowDecimals: true },
    });
  });

  it('interdit de supprimer une unité utilisée et supprime une unité libre après confirmation', async () => {
    del.mockResolvedValueOnce({ response: new Response(null, { status: 204 }) });
    const { user } = await setup();

    expect(screen.getByRole('button', { name: 'Supprimer « Pièce »' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Supprimer « Carton »' }));
    const dialog = await screen.findByRole('dialog', { name: 'Supprimer l’unité « Carton » ?' });
    await user.click(within(dialog).getByRole('button', { name: 'Supprimer' }));

    expect(del).toHaveBeenCalledWith('/api/v1/units/{id}', { params: { path: { id: 'u-carton' } } });
  });

  it('reporte sur le champ un nom déjà utilisé (422)', async () => {
    post.mockResolvedValueOnce(
      apiError(422, { message: 'Cette unité existe déjà.', errors: { name: ['Cette unité existe déjà.'] } }),
    );
    const { user } = await setup();

    await user.click(screen.getByRole('button', { name: 'Ajouter une unité' }));
    const dialog = await screen.findByRole('dialog', { name: 'Nouvelle unité' });
    await user.type(within(dialog).getByLabelText('Nom de l’unité'), 'pièce');
    await user.click(within(dialog).getByRole('button', { name: 'Enregistrer' }));

    expect(post).toHaveBeenCalledWith('/api/v1/units', { body: { name: 'pièce', allowDecimals: false } });
    expect(await within(dialog).findByText('Cette unité existe déjà.')).toBeInTheDocument();
    expect(within(dialog).getAllByText('Cette unité existe déjà.')).toHaveLength(1);
  });
  it('ne supprime qu’une fois en cas de double clic', async () => {
    del.mockImplementation(() => new Promise(() => undefined));
    const { user } = await setup();

    await user.click(screen.getByRole('button', { name: 'Supprimer « Carton »' }));
    const confirm = await screen.findByRole('dialog', { name: 'Supprimer l’unité « Carton » ?' });
    // Sans délai entre les clics : le 2e part avant que TanStack Query ne rende `isPending`
    await userEvent
      .setup({ delay: null })
      .dblClick(within(confirm).getByRole('button', { name: 'Supprimer' }));
    expect(del).toHaveBeenCalledTimes(1);
  });

  it('n’envoie qu’une unité en cas de double clic', async () => {
    post.mockImplementation(() => new Promise(() => undefined));
    const { user } = await setup();

    await user.click(screen.getByRole('button', { name: 'Ajouter une unité' }));
    const dialog = await screen.findByRole('dialog', { name: 'Nouvelle unité' });
    await user.type(within(dialog).getByLabelText('Nom de l’unité'), 'Sac');
    const submit = within(dialog).getByRole('button', { name: 'Enregistrer' });
    await user.dblClick(submit);

    expect(post).toHaveBeenCalledTimes(1);
    expect(submit).toBeDisabled();
  });

  it('règle le délai des produits dormants (30, 60 ou 90 jours)', async () => {
    patch.mockResolvedValueOnce(apiOk({ id: 'c1', name: 'Entreprise Test', dormantDays: 60 }));
    const { user } = await setup();

    const select = await screen.findByLabelText('Produit dormant après');
    expect(select).toHaveValue('90');
    expect(screen.getByRole('button', { name: 'Enregistrer' })).toBeDisabled();
    await user.selectOptions(select, '60');
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }));

    expect(patch).toHaveBeenCalledWith('/api/v1/company', { body: { dormantDays: 60 } });
    // Le formulaire repart de la valeur enregistrée : plus rien à enregistrer
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Enregistrer' })).toBeDisabled();
    });
    expect(screen.getByLabelText('Produit dormant après')).toHaveValue('60');
  });
});
