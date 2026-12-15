import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { ApiError } from '@/shared/api/errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { BackLink } from '@/shared/ui/BackLink';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PageHeader } from '@/shared/ui/PageHeader';
import { PageTitle } from '@/shared/ui/PageTitle';
import { FormSkeleton } from '@/shared/ui/FormSkeleton';
import { notify } from '@/shared/ui/toast';
import { useUpdateProduct } from '../api/mutations';
import { useProduct } from '../api/queries';
import { ProductForm } from '../components/ProductForm';
import { ProductNotFound } from '../components/ProductNotFound';
import { useStockAccess } from '../hooks/useStockAccess';
import {
  productToFormValues,
  type ProductFormValues,
  toUpdateProductPayload,
} from '../schemas/product-schema';

export default function ProductEditPage() {
  const { t } = useTranslation('stock');
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const getErrorMessage = useErrorMessage();
  const access = useStockAccess();
  const product = useProduct(id);
  const update = useUpdateProduct(id);
  const detailHref = `/stock/produits/${id}`;

  if (product.error instanceof ApiError && product.error.status === 404) return <ProductNotFound />;

  const onSubmit = async (values: ProductFormValues) => {
    await update.mutateAsync(toUpdateProductPayload(values, access, access.vatSubject));
    notify.success(t('form.updated'));
    void navigate(detailHref, { replace: true });
  };

  return (
    <>
      <PageTitle title={t('form.editTitle')} />
      <BackLink to={detailHref} label={product.data?.name ?? t('detail.back')} />
      <PageHeader title={t('form.editTitle')} />
      {product.isPending ? (
        <FormSkeleton />
      ) : product.isError ? (
        <ErrorState
          title={t('detail.error')}
          message={getErrorMessage(product.error)}
          onRetry={() => void product.refetch()}
          retrying={product.isRefetching}
        />
      ) : (
        <div className="max-w-4xl">
          <ProductForm
            mode="edit"
            defaultValues={productToFormValues(product.data)}
            access={access}
            vatSubject={access.vatSubject}
            onSubmit={onSubmit}
            cancelHref={detailHref}
            submitting={update.isPending}
          />
        </div>
      )}
    </>
  );
}
