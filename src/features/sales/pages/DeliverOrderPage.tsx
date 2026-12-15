import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { todayIsoDate } from '@/shared/lib/format/date';
import { BackLink } from '@/shared/ui/BackLink';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { Card } from '@/shared/ui/Card';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { FormSkeleton } from '@/shared/ui/FormSkeleton';
import { PageHeader } from '@/shared/ui/PageHeader';
import { PageTitle } from '@/shared/ui/PageTitle';
import { notify } from '@/shared/ui/toast';
import { PackageCheck } from 'lucide-react';
import { useCreateDeliveryNote } from '../api/mutations';
import { useSalesOrder } from '../api/queries';
import type { SalesOrder } from '../api/types';
import { DeliveryQuantitiesForm } from '../components/DeliveryQuantitiesForm';
import { DocumentNotFound } from '../components/DocumentNotFound';
import { isDocumentNotFound } from '../lib/document-errors';
import {
  type DeliveryFormValues,
  defaultQuantities,
  deliveryChoices,
  toDeliveryLines,
} from '../schemas/delivery-schema';

function DeliverForm({ order }: { order: SalesOrder }) {
  const { t } = useTranslation('sales');
  const navigate = useNavigate();
  const create = useCreateDeliveryNote();
  const choices = deliveryChoices(order.lines);
  const orderHref = `/ventes/commandes/${order.id}`;

  if (choices.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={PackageCheck}
          title={t('orders.deliver.nothingLeft')}
          description={t('orders.deliver.hint')}
          action={
            <ButtonLink to={orderHref} variant="secondary">
              {t('orders.deliver.back', { number: order.number })}
            </ButtonLink>
          }
        />
      </Card>
    );
  }

  const onSubmit = async (values: DeliveryFormValues) => {
    // Les identifiants des lignes viennent de la commande lue à l'ouverture : l'API les régénère quand la
    // commande est modifiée, mais une commande avec un BL ne se modifie plus.
    const note = await create.mutateAsync({
      salesOrderId: order.id,
      deliveryDate: values.deliveryDate,
      notes: values.notes || null,
      lines: toDeliveryLines(choices, values.quantities),
    });
    notify.success(t('orders.deliver.created', { number: note.number }));
    void navigate(`/ventes/livraisons/${note.id}`, { replace: true });
  };

  return (
    <DeliveryQuantitiesForm
      choices={choices}
      defaultValues={{ deliveryDate: todayIsoDate(), notes: '', quantities: defaultQuantities(choices) }}
      submitLabel={t('orders.deliver.submit')}
      cancelHref={orderHref}
      onSubmit={onSubmit}
    />
  );
}

/** « Préparer la livraison » depuis une commande : quantités livrées (livraison partielle possible). */
export default function DeliverOrderPage() {
  const { t } = useTranslation('sales');
  const { id = '' } = useParams();
  const getErrorMessage = useErrorMessage();
  // Relue à l'ouverture : quantités restantes à jour
  const order = useSalesOrder(id);
  const number = order.data?.number ?? '';

  return (
    <>
      <PageTitle title={t('orders.deliver.title')} />
      <BackLink to={`/ventes/commandes/${id}`} label={t('orders.deliver.back', { number })} />
      <PageHeader
        title={t('orders.deliver.title')}
        description={
          order.data
            ? t('orders.deliver.subtitle', { number, customer: order.data.customer.name })
            : undefined
        }
      />
      {order.isPending ? (
        <FormSkeleton />
      ) : isDocumentNotFound(order.error) ? (
        <DocumentNotFound
          title={t('order.notFound.title')}
          description={t('order.notFound.description')}
          backLabel={t('order.notFound.back')}
          backTo="/ventes/commandes"
        />
      ) : order.isError ? (
        <ErrorState
          title={t('order.error')}
          message={getErrorMessage(order.error)}
          onRetry={() => void order.refetch()}
          retrying={order.isRefetching}
        />
      ) : (
        <DeliverForm order={order.data} />
      )}
    </>
  );
}
