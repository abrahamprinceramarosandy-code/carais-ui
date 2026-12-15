// @vitest-environment jsdom
import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { todayIsoDate } from '@/shared/lib/format/date';
import { apiError, apiOk, renderApp } from '@/test/render-app';
import RecordPaymentPage from './RecordPaymentPage';

const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/shared/api/client', () => ({ api: { GET: get, POST: post, PATCH: vi.fn(), DELETE: vi.fn() } }));

const invoice = {
  id: 'i1',
  number: 'F-0198',
  status: 'ISSUED',
  isOverdue: true,
  daysOverdue: 45,
  customer: { id: 'c1', name: 'Épicerie Soa' },
  issueDate: '2026-08-20T00:00:00.000Z',
  dueDate: '2026-09-05T00:00:00.000Z',
  total: 1200000,
  amountPaid: 0,
  balanceDue: 1200000,
  payments: [],
};

function setup(data: object = invoice) {
  get.mockImplementation((path: string) => {
    if (path === '/api/v1/invoices/{id}') return Promise.resolve(apiOk(data));
    return Promise.reject(new Error(`GET inattendu : ${path}`));
  });
  return renderApp(<RecordPaymentPage />, {
    path: '/ventes/factures/:id/encaisser',
    url: '/ventes/factures/i1/encaisser',
    role: 'MANAGER',
    extraRoutes: [{ path: '/ventes/factures/:id', element: <p>Fiche facture</p> }],
  });
}

describe('RecordPaymentPage (maquette 09)', () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
  });

  it('tout payer par MVola : la référence est exigée, puis le paiement part à l’API', async () => {
    post.mockResolvedValueOnce(
      apiOk({ ...invoice, status: 'PAID', amountPaid: 1200000, balanceDue: 0 }, 201),
    );
    const { user } = setup();

    expect(await screen.findByText('Facture F-0198 · reste 1 200 000 Ar')).toBeInTheDocument();
    expect(screen.getByText('45 j de retard')).toBeInTheDocument();
    expect(screen.getByLabelText('Montant reçu')).toHaveDisplayValue(/^1\s200\s000$/);
    await user.click(screen.getByRole('radio', { name: 'MVola' }));
    await user.click(screen.getByRole('button', { name: 'Valider l’encaissement' }));
    expect(await screen.findByText('Indiquez la référence.')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Référence de la transaction MVola'), 'MV-2026-001');
    await user.click(screen.getByRole('button', { name: 'Valider l’encaissement' }));

    expect(post).toHaveBeenCalledWith('/api/v1/invoices/{id}/payments', {
      params: { path: { id: 'i1' } },
      body: {
        amount: 1200000,
        method: 'MVOLA',
        paymentDate: todayIsoDate(),
        reference: 'MV-2026-001',
        note: null,
      },
    });
    expect(await screen.findByText('Fiche facture')).toBeInTheDocument();
  });

  it('une partie : montant saisi, refusé au-delà du reste', async () => {
    const { user } = setup();
    await user.click(await screen.findByRole('button', { name: 'Une partie' }));
    const amount = screen.getByLabelText('Montant reçu');
    expect(amount).toHaveValue('');
    await user.type(amount, '1300000');
    await user.click(screen.getByRole('button', { name: 'Valider l’encaissement' }));
    expect(
      await screen.findByText('Le montant dépasse le reste à payer (1 200 000 Ar).'),
    ).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('référence déjà enregistrée (422) : erreur sur le champ', async () => {
    post.mockResolvedValueOnce(
      apiError(422, {
        statusCode: 422,
        message: 'Cette référence est déjà enregistrée (facture F-0001).',
        errors: { reference: ['Cette référence est déjà enregistrée (facture F-0001).'] },
      }),
    );
    const { user } = setup();
    await user.click(await screen.findByRole('radio', { name: 'Orange Money' }));
    await user.type(screen.getByLabelText('Référence de la transaction Orange Money'), 'OM1');
    await user.click(screen.getByRole('button', { name: 'Valider l’encaissement' }));
    expect(
      await screen.findByText('Cette référence est déjà enregistrée (facture F-0001).'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Référence de la transaction Orange Money')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
  });

  it('facture payée : pas de formulaire', async () => {
    setup({ ...invoice, status: 'PAID', balanceDue: 0 });
    expect(await screen.findByText('Cette facture ne reçoit pas de paiement')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Valider l’encaissement' })).not.toBeInTheDocument();
  });
});
