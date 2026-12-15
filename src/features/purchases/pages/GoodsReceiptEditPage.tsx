import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate, useParams } from 'react-router';
import { ApiError } from '@/shared/api/errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { BackLink } from '@/shared/ui/BackLink';
import { ErrorState } from '@/shared/ui/ErrorState';
import { FormSkeleton } from '@/shared/ui/FormSkeleton';
import { PageHeader } from '@/shared/ui/PageHeader';
import { PageTitle } from '@/shared/ui/PageTitle';
import { notify } from '@/shared/ui/toast';
import { useUpdateGoodsReceipt, useValidateGoodsReceipt } from '../api/mutations';
import { useGoodsReceipt } from '../api/queries';
import type { GoodsReceiptDetail } from '../api/types';
import { PurchaseNotFound } from '../components/PurchaseNotFound';
import { ReceiptForm, type ReceiptSubmit } from '../components/ReceiptForm';
import {
  draftReceiptChoices,
  type ReceiptFormValues,
  receiptToFormValues,
  toUpdateReceiptPayload,
} from '../schemas/receipt-schema';

function EditReceipt({ receipt }: { receipt: GoodsReceiptDetail }) {
  const { t } = useTranslation('purchases');
  const navigate = useNavigate();
  const update = useUpdateGoodsReceipt(receipt.id);
  const validate = useValidateGoodsReceipt();
  const choices = draftReceiptChoices(receipt);
  const detailHref = `/achats/receptions/${receipt.id}`;

  const onSubmit = async (values: ReceiptFormValues, mode: ReceiptSubmit) => {
    await update.mutateAsync(toUpdateReceiptPayload(choices, values));
    if (mode === 'validate') {
      await validate.mutateAsync(receipt.id);
      notify.success(t('receipts.form.validated', { number: receipt.number }));
    } else {
      notify.success(t('receipts.form.draftSaved'));
    }
    void navigate(detailHref, { replace: true });
  };

  return (
    <ReceiptForm
      choices={choices}
      defaultValues={receiptToFormValues(receipt)}
      cancelHref={detailHref}
      onSubmit={onSubmit}
    />
  );
}

/** Brouillon de réception seulement : une réception validée revient à sa fiche. */
export default function GoodsReceiptEditPage() {
  const { t } = useTranslation('purchases');
  const { id = '' } = useParams();
  const getErrorMessage = useErrorMessage();
  const receipt = useGoodsReceipt(id);
  const detailHref = `/achats/receptions/${id}`;

  if (receipt.error instanceof ApiError && receipt.error.status === 404) {
    return (
      <PurchaseNotFound
        title={t('receipts.detail.notFound')}
        backTo="/achats/receptions"
        backLabel={t('receipts.detail.back')}
      />
    );
  }
  if (receipt.data && receipt.data.status !== 'DRAFT') return <Navigate to={detailHref} replace />;
  const title = t('receipts.form.editTitle', { number: receipt.data?.number ?? '' });

  return (
    <>
      <PageTitle title={title} />
      <BackLink to={detailHref} label={receipt.data?.number ?? t('receipts.detail.back')} />
      <PageHeader title={title} />
      {receipt.isPending ? (
        <FormSkeleton />
      ) : receipt.isError ? (
        <ErrorState
          title={t('receipts.detail.error')}
          message={getErrorMessage(receipt.error)}
          onRetry={() => void receipt.refetch()}
          retrying={receipt.isRefetching}
        />
      ) : (
        <EditReceipt receipt={receipt.data} />
      )}
    </>
  );
}
