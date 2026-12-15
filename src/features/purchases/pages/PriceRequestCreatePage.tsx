import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router';
import { BackLink } from '@/shared/ui/BackLink';
import { FormSkeleton } from '@/shared/ui/FormSkeleton';
import { PageHeader } from '@/shared/ui/PageHeader';
import { PageTitle } from '@/shared/ui/PageTitle';
import { notify } from '@/shared/ui/toast';
import { useCreatePriceRequest } from '../api/mutations';
import { usePurchaseProduct, useSupplier } from '../api/queries';
import { PriceRequestForm } from '../components/PriceRequestForm';
import {
  EMPTY_PRICE_REQUEST,
  type PriceRequestFormValues,
  productToRequestLine,
  toPriceRequestPayload,
} from '../schemas/price-request-schema';

/**
 * Nouvelle demande de prix, depuis la liste, une fiche fournisseur (?fournisseur=) ou une alerte de stock
 * (?produit=).
 */
export default function PriceRequestCreatePage() {
  const { t } = useTranslation('purchases');
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const productId = params.get('produit') ?? '';
  const supplierId = params.get('fournisseur') ?? '';
  const product = usePurchaseProduct(productId);
  const supplier = useSupplier(supplierId);
  const create = useCreatePriceRequest();
  const loading = (productId !== '' && product.isPending) || (supplierId !== '' && supplier.isPending);

  // Préremplissage : un produit ou un fournisseur introuvable ou inactif est simplement ignoré
  const defaults: PriceRequestFormValues = {
    ...EMPTY_PRICE_REQUEST,
    lines: product.data?.isActive ? [productToRequestLine(product.data)] : [],
    suppliers: supplier.data?.isActive ? [{ id: supplier.data.id, name: supplier.data.name }] : [],
  };

  const onSubmit = async (values: PriceRequestFormValues) => {
    const request = await create.mutateAsync(toPriceRequestPayload(values));
    notify.success(t('priceRequests.form.created', { number: request.number }));
    void navigate(`/achats/demandes-de-prix/${request.id}`, { replace: true });
  };

  return (
    <>
      <PageTitle title={t('priceRequests.form.createTitle')} />
      <BackLink to="/achats/demandes-de-prix" label={t('priceRequests.detail.back')} />
      <PageHeader title={t('priceRequests.form.createTitle')} />
      <div className="max-w-4xl">
        {loading ? (
          <FormSkeleton />
        ) : (
          <PriceRequestForm
            defaultValues={defaults}
            submitLabel={t('priceRequests.form.submitCreate')}
            cancelHref="/achats/demandes-de-prix"
            onSubmit={onSubmit}
          />
        )}
      </div>
    </>
  );
}
