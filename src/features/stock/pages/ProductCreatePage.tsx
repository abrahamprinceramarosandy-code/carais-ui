import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { BackLink } from '@/shared/ui/BackLink';
import { PageHeader } from '@/shared/ui/PageHeader';
import { PageTitle } from '@/shared/ui/PageTitle';
import { notify } from '@/shared/ui/toast';
import { useCreateProduct } from '../api/mutations';
import { ProductForm } from '../components/ProductForm';
import { useStockAccess } from '../hooks/useStockAccess';
import { EMPTY_PRODUCT, type ProductFormValues, toCreateProductPayload } from '../schemas/product-schema';

export default function ProductCreatePage() {
  const { t } = useTranslation('stock');
  const navigate = useNavigate();
  const access = useStockAccess();
  const create = useCreateProduct();

  const onSubmit = async (values: ProductFormValues) => {
    const product = await create.mutateAsync(toCreateProductPayload(values, access, access.vatSubject));
    notify.success(t('form.created'));
    void navigate(`/stock/produits/${product.id}`, { replace: true });
  };

  return (
    <>
      <PageTitle title={t('form.createTitle')} />
      <BackLink to="/stock" label={t('detail.back')} />
      <PageHeader title={t('form.createTitle')} />
      <div className="max-w-4xl">
        <ProductForm
          mode="create"
          defaultValues={EMPTY_PRODUCT}
          access={access}
          vatSubject={access.vatSubject}
          onSubmit={onSubmit}
          cancelHref="/stock"
          submitting={create.isPending}
        />
      </div>
    </>
  );
}
