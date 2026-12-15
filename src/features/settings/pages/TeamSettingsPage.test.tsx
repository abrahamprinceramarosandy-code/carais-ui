// @vitest-environment jsdom
import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiError, apiOk, renderApp } from '@/test/render-app';
import TeamSettingsPage from './TeamSettingsPage';

const { get, post, patch } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), patch: vi.fn() }));
vi.mock('@/shared/api/client', () => ({ api: { GET: get, POST: post, PATCH: patch, DELETE: vi.fn() } }));

const admin = {
  id: 'u-admin',
  fullName: 'Admin Demo',
  email: null,
  phone: '+261340000001',
  role: 'ADMIN',
  isActive: true,
  invitationPending: false,
  lastLoginAt: '2026-10-18T10:25:49Z',
  createdAt: '2026-10-15T20:45:12Z',
};
const toky = {
  ...admin,
  id: 'u-toky',
  fullName: 'Toky Rabe',
  phone: '+261341234567',
  role: 'SALES',
  lastLoginAt: null,
};
const invitation = {
  invitationUrl: 'https://app.carais.mg/invitation/abc123',
  whatsappUrl: 'https://wa.me/261341112233?text=Bonjour',
  message: 'Bonjour Lova, rejoignez Entreprise Test sur Carais : https://app.carais.mg/invitation/abc123',
  expiresAt: '2026-10-25T09:00:00Z',
};

async function setup() {
  get.mockImplementation((path: string) => {
    if (path === '/api/v1/users') return Promise.resolve(apiOk([admin, toky]));
    return Promise.reject(new Error(`GET inattendu : ${path}`));
  });
  const view = renderApp(<TeamSettingsPage />, { path: '/parametres/equipe', url: '/parametres/equipe' });
  await screen.findAllByText('Toky Rabe');
  return view;
}

describe('TeamSettingsPage', () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
    patch.mockReset();
  });

  it('ne propose pas de changer son propre rôle', async () => {
    await setup();

    expect(screen.queryByRole('combobox', { name: 'Rôle de Admin Demo' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('combobox', { name: 'Rôle de Toky Rabe' })[0]).toHaveValue('SALES');
    expect(screen.getAllByText('Vous').length).toBeGreaterThan(0);
  });

  it('change un rôle directement, mais demande confirmation pour nommer un administrateur', async () => {
    patch.mockImplementation((_path: string, { body }: { body: { role: string } }) =>
      Promise.resolve(apiOk({ ...toky, role: body.role })),
    );
    const { user } = await setup();
    const select = screen.getAllByRole('combobox', { name: 'Rôle de Toky Rabe' })[0];
    if (!select) throw new Error('sélecteur absent');

    await user.selectOptions(select, 'WAREHOUSE');
    expect(patch).toHaveBeenLastCalledWith('/api/v1/users/{id}', {
      params: { path: { id: 'u-toky' } },
      body: { role: 'WAREHOUSE' },
    });

    await user.selectOptions(select, 'ADMIN');
    expect(patch).toHaveBeenCalledTimes(1);
    const dialog = await screen.findByRole('dialog', { name: 'Donner tous les droits à Toky Rabe ?' });
    await user.click(within(dialog).getByRole('button', { name: 'Nommer administrateur' }));
    expect(patch).toHaveBeenLastCalledWith('/api/v1/users/{id}', {
      params: { path: { id: 'u-toky' } },
      body: { role: 'ADMIN' },
    });
  });

  it('affiche le nouveau rôle pendant l’enregistrement, et l’ancien si l’API refuse', async () => {
    let respond: (value: unknown) => void = () => undefined;
    patch.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          respond = resolve;
        }),
    );
    const { user } = await setup();
    const select = screen.getAllByRole('combobox', { name: 'Rôle de Toky Rabe' })[0];
    if (!select) throw new Error('sélecteur absent');

    await user.selectOptions(select, 'MANAGER');
    expect(select).toHaveValue('MANAGER');
    expect(select).toBeDisabled();

    respond(apiError(422, { message: 'Modification refusée.' }));
    await waitFor(() => {
      expect(select).toHaveValue('SALES');
    });
    expect(select).toBeEnabled();
  });

  it('exige l’e-mail pour inviter (il reçoit les codes de connexion)', async () => {
    const { user } = await setup();

    await user.click(screen.getByRole('button', { name: 'Inviter une personne' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText('Nom complet'), 'Lova');
    await user.type(within(dialog).getByLabelText('Téléphone'), '034 11 122 33');
    await user.click(within(dialog).getByRole('button', { name: 'Créer l’invitation' }));

    expect(
      await within(dialog).findByText(
        'L’e-mail est obligatoire : les codes de connexion sont envoyés par e-mail.',
      ),
    ).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('crée l’invitation puis affiche le lien à envoyer par WhatsApp', async () => {
    post.mockResolvedValueOnce(
      apiOk(
        {
          user: { ...toky, id: 'u-lova', fullName: 'Lova', role: 'MANAGER', invitationPending: true },
          invitation,
        },
        201,
      ),
    );
    const { user } = await setup();

    await user.click(screen.getByRole('button', { name: 'Inviter une personne' }));
    const form = await screen.findByRole('dialog');
    await user.type(within(form).getByLabelText('Nom complet'), 'Lova');
    await user.type(within(form).getByLabelText('E-mail'), 'lova@exemple.mg');
    await user.type(within(form).getByLabelText('Téléphone'), '034 11 122 33');
    await user.selectOptions(within(form).getByLabelText('Rôle'), 'MANAGER');
    await user.click(within(form).getByRole('button', { name: 'Créer l’invitation' }));

    expect(post).toHaveBeenCalledWith('/api/v1/users', {
      body: { fullName: 'Lova', email: 'lova@exemple.mg', role: 'MANAGER', phone: '034 11 122 33' },
    });
    const result = await screen.findByRole('dialog', { name: 'Invitation prête' });
    expect(within(result).getByLabelText('Lien à envoyer')).toHaveValue(invitation.invitationUrl);
    expect(within(result).getByRole('link', { name: 'Envoyer par WhatsApp' })).toHaveAttribute(
      'href',
      invitation.whatsappUrl,
    );
  });

  it('reporte sur le champ un numéro déjà utilisé (422)', async () => {
    post.mockResolvedValueOnce(
      apiError(422, {
        message: 'Ce numéro est déjà utilisé par un autre compte.',
        errors: { phone: ['Ce numéro est déjà utilisé par un autre compte.'] },
      }),
    );
    const { user } = await setup();

    await user.click(screen.getByRole('button', { name: 'Inviter une personne' }));
    const form = await screen.findByRole('dialog');
    await user.type(within(form).getByLabelText('Nom complet'), 'Lova');
    await user.type(within(form).getByLabelText('E-mail'), 'lova@exemple.mg');
    await user.type(within(form).getByLabelText('Téléphone'), '034 00 000 01');
    await user.click(within(form).getByRole('button', { name: 'Créer l’invitation' }));

    expect(await within(form).findByLabelText('Téléphone')).toHaveAttribute('aria-invalid', 'true');
  });
});
