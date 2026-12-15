import { Lock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { apiDateToIso } from '@/shared/lib/format/date';
import { BackLink } from '@/shared/ui/BackLink';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { Card } from '@/shared/ui/Card';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { FormSkeleton } from '@/shared/ui/FormSkeleton';
import { PageHeader } from '@/shared/ui/PageHeader';
import { PageTitle } from '@/shared/ui/PageTitle';
import { notify } from '@/shared/ui/toast';
import { useUpdateDeliveryNote } from '../api/mutations';
import { useDeliveryNote, useSalesOrder } from '../api/queries';
import type { DeliveryNote } from '../api/types';
import { DeliveryQuantitiesForm } from '../components/DeliveryQuantitiesForm';
import { DocumentNotFound } from '../components/DocumentNotFound';
import { isDocumentNotFound } from '../lib/document-errors';
import { deliveryNoteActions } from '../lib/document-status';
import {
  type DeliveryFormValues,
  defaultQuantities,
  deliveryChoices,
  toDeliveryLines,
} from '../schemas/delivery-schema';

/** Quantités d'un BL préparé, d'après les restes de sa commande (le BL est compté comme préparé). */
function EditForm({ note, orderId }: { note: DeliveryNote; orderId: string }) {
  const { t } = useTranslation('sales');
  const navigate = useNavigate();
  const getErrorMessage = useErrorMessage();
  const order = useSalesOrder(orderId);
  const update = useUpdateDeliveryNote(note.id);
  const detailHref = `/ventes/livraisons/${note.id}`;

  if (order.isPending) return <FormSkeleton />;
  if (order.isError) {
    return (
      <ErrorState
        title={t('order.error')}
        message={getErrorMessage(order.error)}
        onRetry={() => void order.refetch()}
        retrying={order.isRefetching}
      />
    );
  }
  const current = new Map(
    note.lines.flatMap((line) =>
      line.salesOrderLineId ? [[line.salesOrderLineId, line.quantity] as const] : [],
    ),
  );
  const choices = deliveryChoices(order.data.lines, current);

  const onSubmit = async (values: DeliveryFormValues) => {
    await update.mutateAsync({
      deliveryDate: values.deliveryDate,
      notes: values.notes || null,
      lines: toDeliveryLines(choices, values.quantities),
    });
    notify.success(t('deliveries.actions.saved'));
    void navigate(detailHref, { replace: true });
  };

  return (
    <DeliveryQuantitiesForm
      choices={choices}
      defaultValues={{
        deliveryDate: apiDateToIso(note.deliveryDate),
        notes: note.notes ?? '',
        quantities: defaultQuantities(choices, current),
      }}
      submitLabel={t('deliveries.edit.submit')}
      cancelHref={detailHref}
      onSubmit={onSubmit}
    />
  );
}

export default function DeliveryNoteEditPage() {
  const { t } = useTranslation('sales');
  const { id = '' } = useParams();
  const getErrorMessage = useErrorMessage();
  const note = useDeliveryNote(id);
  const detailHref = `/ventes/livraisons/${id}`;
  const number = note.data?.number ?? '';

  let content;
  if (note.isPending) content = <FormSkeleton />;
  else if (isDocumentNotFound(note.error)) {
    content = (
      <DocumentNotFound
        title={t('deliveries.detail.notFound.title')}
        description={t('deliveries.detail.notFound.description')}
        backLabel={t('deliveries.detail.notFound.back')}
        backTo="/ventes/livraisons"
      />
    );
  } else if (note.isError) {
    content = (
      <ErrorState
        title={t('deliveries.detail.error')}
        message={getErrorMessage(note.error)}
        onRetry={() => void note.refetch()}
        retrying={note.isRefetching}
      />
    );
  } else if (!deliveryNoteActions(note.data.status).edit || !note.data.salesOrder) {
    content = (
      <Card>
        <EmptyState
          icon={Lock}
          title={t('editor.locked.title')}
          description={t('deliveries.actions.confirm.validateMessage')}
          action={
            <ButtonLink to={detailHref} variant="secondary">
              {t('editor.locked.back')}
            </ButtonLink>
          }
        />
      </Card>
    );
  } else content = <EditForm note={note.data} orderId={note.data.salesOrder.id} />;

  return (
    <>
      <PageTitle title={t('deliveries.edit.title', { number })} />
      <BackLink to={detailHref} label={t('deliveries.detail.title', { number })} />
      <PageHeader title={t('deliveries.edit.title', { number })} />
      {content}
    </>
  );
}
