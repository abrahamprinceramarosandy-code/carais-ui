import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { ApiError } from '@/shared/api/errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { formatDate, todayIsoDate } from '@/shared/lib/format/date';
import { Alert } from '@/shared/ui/Alert';
import { BackLink } from '@/shared/ui/BackLink';
import { ErrorState } from '@/shared/ui/ErrorState';
import { FormSkeleton } from '@/shared/ui/FormSkeleton';
import { PageTitle } from '@/shared/ui/PageTitle';
import { notify } from '@/shared/ui/toast';
import { useCreateGoodsReceipt, useValidateGoodsReceipt } from '../api/mutations';
import { usePurchaseOrder } from '../api/queries';
import type { PurchaseOrderDetail } from '../api/types';
import { PurchaseNotFound } from '../components/PurchaseNotFound';
import { ReceiptForm, type ReceiptSubmit } from '../components/ReceiptForm';
import { purchaseOrderActions } from '../lib/purchase-status';
import {
  defaultReceipt,
  type ReceiptFormValues,
  receiptChoices,
  toCreateReceiptPayload,
} from '../schemas/receipt-schema';

function Receive({ order }: { order: PurchaseOrderDetail }) {
  const { t } = useTranslation('purchases');
  const navigate = useNavigate();
  const getErrorMessage = useErrorMessage();
  const create = useCreateGoodsReceipt();
  const validate = useValidateGoodsReceipt();
  const choices = receiptChoices(order.lines);
  const orderHref = `/achats/bons-de-commande/${order.id}`;

  if (!purchaseOrderActions(order).receive)
    return <Alert tone="info">{t('receipts.form.notReceivable')}</Alert>;
  if (choices.length === 0) return <Alert tone="info">{t('receipts.form.nothingToReceive')}</Alert>;

  // Création en brouillon puis validation (entrée en stock) : deux appels de l'API
  const onSubmit = async (values: ReceiptFormValues, mode: ReceiptSubmit) => {
    const receipt = await create.mutateAsync(toCreateReceiptPayload(order.id, choices, values));
    const detailHref = `/achats/receptions/${receipt.id}`;
    if (mode === 'draft') {
      notify.success(t('receipts.form.savedDraft', { number: receipt.number }));
      void navigate(detailHref, { replace: true });
      return;
    }
    try {
      await validate.mutateAsync(receipt.id);
      notify.success(t('receipts.form.validated', { number: receipt.number }));
      void navigate(orderHref, { replace: true });
    } catch (error) {
      // Le brouillon existe : on l'ouvre pour corriger et valider à nouveau
      notify.error(
        t('receipts.form.partialFailure', { number: receipt.number, message: getErrorMessage(error) }),
      );
      void navigate(detailHref, { replace: true });
    }
  };

  return (
    <ReceiptForm
      choices={choices}
      defaultValues={defaultReceipt(choices, todayIsoDate())}
      cancelHref={orderHref}
      onSubmit={onSubmit}
    />
  );
}

/** Réception d'un bon de commande envoyé : réception partielle possible, écarts signalés. */
export default function ReceivePurchaseOrderPage() {
  const { t } = useTranslation('purchases');
  const { id = '' } = useParams();
  const getErrorMessage = useErrorMessage();
  const order = usePurchaseOrder(id);

  if (order.error instanceof ApiError && order.error.status === 404) {
    return (
      <PurchaseNotFound
        title={t('orders.detail.notFound')}
        backTo="/achats/bons-de-commande"
        backLabel={t('orders.detail.back')}
      />
    );
  }

  return (
    <>
      <PageTitle title={t('receipts.form.title')} />
      <BackLink
        to={`/achats/bons-de-commande/${id}`}
        label={order.data ? t('orders.detail.title', { number: order.data.number }) : t('orders.detail.back')}
      />
      <header className="mb-6 flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight text-text md:text-title">
            {t('receipts.form.title')}
          </h1>
          {order.data && (
            <span className="rounded-pill bg-info-bg px-2 py-0.5 text-xs font-semibold text-info-fg">
              {t('receipts.form.orderSent', { date: formatDate(order.data.orderDate) })}
            </span>
          )}
        </div>
        {order.data && (
          <p className="text-md text-text-secondary">
            {t('receipts.form.intro', { supplier: order.data.supplier.name })}
          </p>
        )}
      </header>
      {order.isPending ? (
        <FormSkeleton />
      ) : order.isError ? (
        <ErrorState
          title={t('orders.detail.error')}
          message={getErrorMessage(order.error)}
          onRetry={() => void order.refetch()}
          retrying={order.isRefetching}
        />
      ) : (
        <Receive order={order.data} />
      )}
    </>
  );
}
