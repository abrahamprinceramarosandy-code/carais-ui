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
import { useUpdatePriceRequest } from '../api/mutations';
import { usePriceRequest } from '../api/queries';
import { PriceRequestForm } from '../components/PriceRequestForm';
import { PurchaseNotFound } from '../components/PurchaseNotFound';
import {
  type PriceRequestFormValues,
  priceRequestToFormValues,
  toPriceRequestPayload,
} from '../schemas/price-request-schema';

/** Brouillon seulement : une demande envoyée revient à sa fiche. */
export default function PriceRequestEditPage() {
  const { t } = useTranslation('purchases');
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const getErrorMessage = useErrorMessage();
  const request = usePriceRequest(id);
  const update = useUpdatePriceRequest(id);
  const detailHref = `/achats/demandes-de-prix/${id}`;

  if (request.error instanceof ApiError && request.error.status === 404) {
    return (
      <PurchaseNotFound
        title={t('priceRequests.detail.notFound')}
        backTo="/achats/demandes-de-prix"
        backLabel={t('priceRequests.detail.back')}
      />
    );
  }
  if (request.data && request.data.status !== 'DRAFT') return <Navigate to={detailHref} replace />;

  const title = t('priceRequests.form.editTitle', { number: request.data?.number ?? '' });
  const onSubmit = async (values: PriceRequestFormValues) => {
    await update.mutateAsync(toPriceRequestPayload(values));
    notify.success(t('priceRequests.form.saved'));
    void navigate(detailHref, { replace: true });
  };

  return (
    <>
      <PageTitle title={title} />
      <BackLink to={detailHref} label={request.data?.number ?? t('priceRequests.detail.back')} />
      <PageHeader title={title} />
      <div className="max-w-4xl">
        {request.isPending ? (
          <FormSkeleton />
        ) : request.isError ? (
          <ErrorState
            title={t('priceRequests.detail.error')}
            message={getErrorMessage(request.error)}
            onRetry={() => void request.refetch()}
            retrying={request.isRefetching}
          />
        ) : (
          <PriceRequestForm
            defaultValues={priceRequestToFormValues(request.data)}
            submitLabel={t('priceRequests.form.submitEdit')}
            cancelHref={detailHref}
            onSubmit={onSubmit}
          />
        )}
      </div>
    </>
  );
}
