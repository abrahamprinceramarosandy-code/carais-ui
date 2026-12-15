import { useTranslation } from 'react-i18next';
import { useMoney } from '@/shared/hooks/useMoney';
import { Navigate, useNavigate, useParams } from 'react-router';
import { ApiError } from '@/shared/api/errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { BackLink } from '@/shared/ui/BackLink';
import { ErrorState } from '@/shared/ui/ErrorState';
import { FormSkeleton } from '@/shared/ui/FormSkeleton';
import { PageHeader } from '@/shared/ui/PageHeader';
import { PageTitle } from '@/shared/ui/PageTitle';
import { notify } from '@/shared/ui/toast';
import { useUpdatePurchaseOrder } from '../api/mutations';
import { usePurchaseOrder } from '../api/queries';
import { PurchaseNotFound } from '../components/PurchaseNotFound';
import { PurchaseOrderForm } from '../components/PurchaseOrderForm';
import {
  type PurchaseOrderFormValues,
  purchaseOrderToFormValues,
  toPurchaseOrderPayload,
} from '../schemas/purchase-order-schema';

/** Brouillon seulement : un bon de commande envoyé revient à sa fiche. */
export default function PurchaseOrderEditPage() {
  const { t } = useTranslation('purchases');
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const getErrorMessage = useErrorMessage();
  const order = usePurchaseOrder(id);
  const update = useUpdatePurchaseOrder(id);
  const money = useMoney();
  const detailHref = `/achats/bons-de-commande/${id}`;

  if (order.error instanceof ApiError && order.error.status === 404) {
    return (
      <PurchaseNotFound
        title={t('orders.detail.notFound')}
        backTo="/achats/bons-de-commande"
        backLabel={t('orders.detail.back')}
      />
    );
  }
  if (order.data && order.data.status !== 'DRAFT') return <Navigate to={detailHref} replace />;

  const title = t('orders.form.editTitle', { number: order.data?.number ?? '' });
  const onSubmit = async (values: PurchaseOrderFormValues) => {
    await update.mutateAsync(toPurchaseOrderPayload(values, money.decimals));
    notify.success(t('orders.form.saved'));
    void navigate(detailHref, { replace: true });
  };

  return (
    <>
      <PageTitle title={title} />
      <BackLink to={detailHref} label={order.data?.number ?? t('orders.detail.back')} />
      <PageHeader title={title} />
      <div className="max-w-5xl">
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
          <PurchaseOrderForm
            defaultValues={purchaseOrderToFormValues(order.data, money.decimals)}
            currentSupplier={order.data.supplier}
            submitLabel={t('orders.form.submitEdit')}
            cancelHref={detailHref}
            onSubmit={onSubmit}
          />
        )}
      </div>
    </>
  );
}
