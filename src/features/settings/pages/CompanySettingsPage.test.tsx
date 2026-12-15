// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiError, apiOk, renderApp } from '@/test/render-app';
import CompanySettingsPage from './CompanySettingsPage';

const { get, patch, post, del } = vi.hoisted(() => ({
  get: vi.fn(),
  patch: vi.fn(),
  post: vi.fn(),
  del: vi.fn(),
}));
vi.mock('@/shared/api/client', () => ({ api: { GET: get, POST: post, PATCH: patch, DELETE: del } }));

const company = {
  id: 'c1',
  name: 'Entreprise Test',
  legalForm: null,
  address: 'Lot II M 45 Analakely',
  city: 'Antananarivo',
  phone: '+261340000000',
  email: null,
  logoUrl: null,
  nif: '4001234567',
  stat: null,
  rcs: null,
  taxRegime: null,
  vatSubject: false,
  vatRate: 20,
  invoiceFooter: null,
  termsAndConditions: null,
  bankDetails: null,
  mobileMoneyDetails: null,
  country: 'MG',
  currency: 'MGA',
  currencyDecimals: 0,
  timezone: 'Indian/Antananarivo',
  licenseExpiresAt: '2027-10-15T20:45:11.669Z',
};

async function setup() {
  get.mockImplementation((path: string) => {
    if (path === '/api/v1/company') return Promise.resolve(apiOk(company));
    if (path === '/api/v1/auth/me') return Promise.resolve(apiOk({}));
    return Promise.reject(new Error(`GET inattendu : ${path}`));
  });
  const view = renderApp(<CompanySettingsPage />, {
    path: '/parametres/entreprise',
    url: '/parametres/entreprise',
  });
  await screen.findByLabelText('Raison sociale');
  return view;
}

describe('CompanySettingsPage', () => {
  beforeEach(() => {
    get.mockReset();
    patch.mockReset();
    post.mockReset();
    del.mockReset();
  });

  it('affiche les informations et n’active « Enregistrer » qu’après une modification', async () => {
    const { user } = await setup();

    expect(screen.getByLabelText('Raison sociale')).toHaveValue('Entreprise Test');
    expect(screen.getByLabelText('Téléphone')).toHaveValue('+261 34 00 000 00');
    expect(screen.getByText('Licence valable jusqu’au 15/10/2027')).toBeInTheDocument();
    const save = screen.getByRole('button', { name: 'Enregistrer' });
    expect(save).toBeDisabled();

    await user.type(screen.getByLabelText('STAT'), '46101');
    expect(save).toBeEnabled();
  });

  it('envoie null pour les champs vidés', async () => {
    patch.mockResolvedValueOnce(apiOk({ ...company, nif: null, legalForm: 'SARL' }));
    const { user } = await setup();

    await user.clear(screen.getByLabelText('NIF'));
    await user.type(screen.getByLabelText('Forme juridique'), 'SARL');
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }));

    expect(patch).toHaveBeenCalledWith('/api/v1/company', {
      body: expect.objectContaining({
        nif: null,
        legalForm: 'SARL',
        email: null,
        name: 'Entreprise Test',
      }) as object,
    });
    expect(await screen.findByRole('button', { name: 'Enregistrer' })).toBeDisabled();
  });

  it('reporte les erreurs 422 de l’API sur les champs', async () => {
    patch.mockResolvedValueOnce(
      apiError(422, {
        message: 'Numéro de téléphone invalide.',
        errors: { phone: ['Numéro de téléphone invalide.'] },
      }),
    );
    const { user } = await setup();

    await user.clear(screen.getByLabelText('Téléphone'));
    await user.type(screen.getByLabelText('Téléphone'), '+261 99 999 99 99');
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }));

    expect(await screen.findByLabelText('Téléphone')).toHaveAttribute('aria-invalid', 'true');
  });

  it('propose « Réessayer » si l’entreprise ne se charge pas', async () => {
    get.mockResolvedValue(apiError(500, { message: 'Erreur' }));
    renderApp(<CompanySettingsPage />, { path: '/parametres/entreprise', url: '/parametres/entreprise' });

    expect(
      await screen.findByText('Impossible de charger les informations de l’entreprise.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Réessayer' })).toBeInTheDocument();
  });
  it('envoie un logo PNG en multipart et l’affiche depuis l’API', async () => {
    post.mockResolvedValueOnce(apiOk({ ...company, logoUrl: '/api/v1/company/logo?v=1' }));
    const { container } = await setup();

    const input = container.querySelector('input[type="file"]');
    if (!(input instanceof HTMLInputElement)) throw new Error('champ fichier absent');
    const file = new File(['png'], 'logo.png', { type: 'image/png' });
    fireEvent.change(input, { target: { files: [file] } });

    await vi.waitFor(() => {
      expect(post).toHaveBeenCalledTimes(1);
    });
    const [path, options] = post.mock.calls[0] as [string, { bodySerializer: () => FormData }];
    expect(path).toBe('/api/v1/company/logo');
    expect(options.bodySerializer().get('file')).toBe(file);
    const logo = await screen.findByRole('img', { name: 'Logo de Entreprise Test' });
    expect(logo.getAttribute('src')?.endsWith('/api/v1/company/logo?v=1')).toBe(true);
    expect(screen.getByRole('button', { name: 'Changer le logo' })).toBeInTheDocument();
  });

  it('refuse un fichier qui n’est pas une image PNG ou JPEG, sans l’envoyer', async () => {
    const { container } = await setup();

    const input = container.querySelector('input[type="file"]');
    if (!(input instanceof HTMLInputElement)) throw new Error('champ fichier absent');
    fireEvent.change(input, {
      target: { files: [new File(['<svg/>'], 'logo.svg', { type: 'image/svg+xml' })] },
    });

    expect(await screen.findByRole('alert')).toHaveTextContent(/envoyez une image PNG ou JPEG/);
    expect(post).not.toHaveBeenCalled();
  });

  it('retire le logo après confirmation', async () => {
    get.mockImplementation((path: string) => {
      if (path === '/api/v1/company')
        return Promise.resolve(apiOk({ ...company, logoUrl: '/api/v1/company/logo?v=1' }));
      return Promise.resolve(apiOk({}));
    });
    del.mockResolvedValueOnce(apiOk(company));
    const view = renderApp(<CompanySettingsPage />, {
      path: '/parametres/entreprise',
      url: '/parametres/entreprise',
    });
    await view.user.click(await screen.findByRole('button', { name: 'Retirer' }));
    await view.user.click(await screen.findByRole('button', { name: 'Retirer le logo' }));

    expect(del).toHaveBeenCalledWith('/api/v1/company/logo');
    expect(await screen.findByRole('button', { name: 'Envoyer un logo' })).toBeInTheDocument();
  });
});
