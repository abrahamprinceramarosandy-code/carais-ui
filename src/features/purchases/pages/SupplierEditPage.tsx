import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { ApiError } from '@/shared/api/errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { BackLink } from '@/shared/ui/BackLink';
import { ErrorState } from '@/shared/ui/ErrorState';
import { FormSkeleton } from '@/shared/ui/FormSkeleton';
import { PageHeader } from '@/shared/ui/PageHeader';
import { PageTitle } from '@/shared/ui/PageTitle';
import { notify } from '@/shared/ui/toast';
import { useUpdateSupplier } from '../api/mutations';
import { useSupplier } from '../api/queries';
import { PurchaseNotFound } from '../components/PurchaseNotFound';
import { SupplierForm } from '../components/SupplierForm';
import { type SupplierFormValues, supplierToFormValues, toSupplierPayload } from '../schemas/supplier-schema';

export default function SupplierEditPage() {
  const { t } = useTranslation('purchases');
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const getErrorMessage = useErrorMessage();
  const supplier = useSupplier(id);
  const update = useUpdateSupplier(id);
  const detailHref = `/achats/fournisseurs/${id}`;

  if (supplier.error instanceof ApiError && supplier.error.status === 404) {
    return (
      <PurchaseNotFound
        title={t('suppliers.detail.notFound')}
        backTo="/achats/fournisseurs"
        backLabel={t('suppliers.detail.back')}
      />
    );
  }

  const onSubmit = async (values: SupplierFormValues) => {
    await update.mutateAsync(toSupplierPayload(values));
    notify.success(t('suppliers.form.saved'));
    void navigate(detailHref, { replace: true });
  };

  return (
    <>
      <PageTitle title={t('suppliers.form.editTitle')} />
      <BackLink to={detailHref} label={supplier.data?.name ?? t('suppliers.detail.back')} />
      <PageHeader title={t('suppliers.form.editTitle')} />
      {supplier.isPending ? (
        <FormSkeleton />
      ) : supplier.isError ? (
        <ErrorState
          title={t('suppliers.detail.error')}
          message={getErrorMessage(supplier.error)}
          onRetry={() => void supplier.refetch()}
          retrying={supplier.isRefetching}
        />
      ) : (
        <div className="max-w-4xl">
          <SupplierForm
            mode="edit"
            defaultValues={supplierToFormValues(supplier.data)}
            onSubmit={onSubmit}
            cancelHref={detailHref}
            submitting={update.isPending}
          />
        </div>
      )}
    </>
  );
}
