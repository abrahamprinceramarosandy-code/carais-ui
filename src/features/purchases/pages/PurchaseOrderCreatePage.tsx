import { useTranslation } from 'react-i18next';
import { useMoney } from '@/shared/hooks/useMoney';
import { useNavigate, useSearchParams } from 'react-router';
import { todayIsoDate } from '@/shared/lib/format/date';
import { BackLink } from '@/shared/ui/BackLink';
import { FormSkeleton } from '@/shared/ui/FormSkeleton';
import { PageHeader } from '@/shared/ui/PageHeader';
import { PageTitle } from '@/shared/ui/PageTitle';
import { notify } from '@/shared/ui/toast';
import { useCreatePurchaseOrder } from '../api/mutations';
import { usePurchaseProduct } from '../api/queries';
import { PurchaseOrderForm } from '../components/PurchaseOrderForm';
import {
  emptyPurchaseOrder,
  type PurchaseOrderFormValues,
  productToOrderLine,
  toPurchaseOrderPayload,
} from '../schemas/purchase-order-schema';

/** Bon de commande direct, depuis la liste, une fiche fournisseur (?fournisseur=) ou un produit (?produit=). */
export default function PurchaseOrderCreatePage() {
  const { t } = useTranslation('purchases');
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const supplierId = params.get('fournisseur') ?? '';
  const productId = params.get('produit') ?? '';
  const product = usePurchaseProduct(productId);
  const create = useCreatePurchaseOrder();
  const money = useMoney();
  const loading = productId !== '' && product.isPending;

  const defaults: PurchaseOrderFormValues = {
    ...emptyPurchaseOrder(todayIsoDate(), supplierId),
    lines: product.data?.isActive ? [productToOrderLine(product.data)] : [],
  };

  const onSubmit = async (values: PurchaseOrderFormValues) => {
    const order = await create.mutateAsync(toPurchaseOrderPayload(values, money.decimals));
    notify.success(t('orders.form.created', { number: order.number }));
    void navigate(`/achats/bons-de-commande/${order.id}`, { replace: true });
  };

  return (
    <>
      <PageTitle title={t('orders.form.createTitle')} />
      <BackLink to="/achats/bons-de-commande" label={t('orders.detail.back')} />
      <PageHeader title={t('orders.form.createTitle')} />
      <div className="max-w-5xl">
        {loading ? (
          <FormSkeleton />
        ) : (
          <PurchaseOrderForm
            defaultValues={defaults}
            submitLabel={t('orders.form.submitCreate')}
            cancelHref="/achats/bons-de-commande"
            onSubmit={onSubmit}
          />
        )}
      </div>
    </>
  );
}
