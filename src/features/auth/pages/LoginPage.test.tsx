// @vitest-environment jsdom
import '@/shared/i18n';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sessionKey } from '@/shared/auth/session';
import LoginPage from './LoginPage';

const { post } = vi.hoisted(() => ({ post: vi.fn() }));
vi.mock('@/shared/api/client', () => ({ api: { POST: post, GET: vi.fn() } }));

const ok = (data: unknown) => ({ data, response: new Response(null, { status: 200 }) });

function renderLogin() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter([{ path: '/connexion', element: <LoginPage /> }], {
    initialEntries: ['/connexion'],
  });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { queryClient, user: userEvent.setup() };
}

describe('LoginPage', () => {
  beforeEach(() => {
    post.mockReset();
  });

  it('valide les champs avant tout appel à l’API', async () => {
    const { user } = renderLogin();
    await user.click(screen.getByRole('button', { name: 'Se connecter' }));

    expect(
      await screen.findByText('Saisissez votre numéro de téléphone ou votre e-mail.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Saisissez votre mot de passe.')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('affiche l’étape code quand l’API demande un OTP, puis ouvre la session', async () => {
    const authUser = {
      id: 'u1',
      fullName: 'Admin Demo',
      role: 'ADMIN',
      company: {
        id: 'c1',
        name: 'Entreprise Test',
        vatSubject: false,
        country: 'MG',
        currency: 'MGA',
        currencyDecimals: 0,
      },
    };
    post
      .mockResolvedValueOnce(
        ok({ status: 'otp_required', challengeId: 'ch-1', channel: 'sms', destination: '+261 ••• •• 910' }),
      )
      .mockResolvedValueOnce(ok(authUser));
    const { user, queryClient } = renderLogin();

    await user.type(screen.getByLabelText('Numéro de téléphone ou e-mail'), '034 00 000 01');
    await user.type(screen.getByLabelText('Mot de passe'), 'secret-de-test');
    await user.click(screen.getByRole('button', { name: 'Se connecter' }));

    expect(post).toHaveBeenNthCalledWith(1, '/api/v1/auth/login', {
      body: { identifier: '034 00 000 01', password: 'secret-de-test', rememberMe: false, country: 'MG' },
    });
    expect(
      await screen.findByText('Saisissez le code à 6 chiffres envoyé par SMS au +261 ••• •• 910.'),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText('Code de vérification'), '123 456');
    await user.click(screen.getByRole('button', { name: 'Valider' }));

    expect(post).toHaveBeenNthCalledWith(2, '/api/v1/auth/otp/verify', {
      body: { challengeId: 'ch-1', code: '123456', rememberDevice: true },
    });
    await vi.waitFor(() => {
      expect(queryClient.getQueryData(sessionKey)).toEqual({ user: authUser });
    });
  });

  it('affiche le message de l’API en cas d’identifiants incorrects', async () => {
    post.mockResolvedValueOnce({
      error: { message: 'Identifiant ou mot de passe incorrect.', statusCode: 401 },
      response: new Response(null, { status: 401 }),
    });
    const { user } = renderLogin();

    await user.type(screen.getByLabelText('Numéro de téléphone ou e-mail'), 'inconnu@exemple.mg');
    await user.type(screen.getByLabelText('Mot de passe'), 'mauvais');
    await user.click(screen.getByRole('button', { name: 'Se connecter' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Identifiant ou mot de passe incorrect.');
  });
  it('erreur 422 sur un champ : affichée sous le champ seulement, pas en double dans un bandeau', async () => {
    post.mockResolvedValueOnce({
      error: {
        statusCode: 422,
        message: 'La saisie contient des erreurs.',
        errors: { identifier: ['Numéro de téléphone invalide.'] },
      },
      response: new Response(null, { status: 422 }),
    });
    const { user } = renderLogin();

    await user.type(screen.getByLabelText('Numéro de téléphone ou e-mail'), '0000');
    await user.type(screen.getByLabelText('Mot de passe'), 'secret');
    await user.click(screen.getByRole('button', { name: 'Se connecter' }));

    expect(await screen.findByText('Numéro de téléphone invalide.')).toBeInTheDocument();
    expect(screen.queryByText('La saisie contient des erreurs.')).not.toBeInTheDocument();
  });
});
