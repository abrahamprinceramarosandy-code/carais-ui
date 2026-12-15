import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router';
import { useMoney } from '@/shared/hooks/useMoney';
import { todayIsoDate } from '@/shared/lib/format/date';
import { BackLink } from '@/shared/ui/BackLink';
import { FormSkeleton } from '@/shared/ui/FormSkeleton';
import { PageHeader } from '@/shared/ui/PageHeader';
import { PageTitle } from '@/shared/ui/PageTitle';
import { notify } from '@/shared/ui/toast';
import { useCreateInvoice, useCreateOrder } from '../api/mutations';
import { useCustomerOption } from '../api/queries';
import { DocumentEditorForm } from '../components/DocumentEditorForm';
import {
  type DocumentFormValues,
  emptyDocumentValues,
  toCreateInvoicePayload,
  toCreateOrderPayload,
} from '../schemas/document-schema';

type CreatableKind = 'order' | 'invoice';

const LIST_HREF: Record<CreatableKind, string> = { order: '/ventes/commandes', invoice: '/ventes/factures' };

/**
 * « Nouvelle commande » (vente sans devis) et « Nouvelle facture » (facture directe, vente au comptoir),
 * depuis la liste ou depuis la fiche client (?client=<id>, client prérempli).
 */
function DocumentCreatePage({ kind }: { kind: CreatableKind }) {
  const { t } = useTranslation('sales');
  const navigate = useNavigate();
  const money = useMoney();
  const [params] = useSearchParams();
  const customerId = params.get('client');
  const customer = useCustomerOption(customerId);
  const createOrder = useCreateOrder();
  const createInvoice = useCreateInvoice();
  // Client introuvable ou inactif : on laisse choisir dans la liste
  const initialCustomer = customer.data?.isActive ? customer.data : null;
  const loading = Boolean(customerId) && customer.isPending;
  const title = t(`editor.kinds.${kind}.createTitle`);

  const onSubmit = async (values: DocumentFormValues) => {
    if (kind === 'order') {
      const order = await createOrder.mutateAsync(toCreateOrderPayload(values, money.decimals));
      notify.success(t('editor.kinds.order.created', { number: order.number }));
      void navigate(`/ventes/commandes/${order.id}`, { replace: true });
    } else {
      const invoice = await createInvoice.mutateAsync(toCreateInvoicePayload(values, money.decimals));
      notify.success(t('editor.kinds.invoice.created'));
      void navigate(`/ventes/factures/${invoice.id}`, { replace: true });
    }
  };

  return (
    <>
      <PageTitle title={title} />
      <BackLink to={LIST_HREF[kind]} label={t(`nav.${kind === 'order' ? 'orders' : 'invoices'}`)} />
      <PageHeader title={title} />
      {loading ? (
        <FormSkeleton />
      ) : (
        <DocumentEditorForm
          key={initialCustomer?.id ?? 'new'}
          kind={kind}
          mode="create"
          defaultValues={{
            ...emptyDocumentValues(initialCustomer?.id ?? '', todayIsoDate(), kind),
            salesRepId: initialCustomer?.salesRep?.id ?? '',
          }}
          initialCustomer={initialCustomer}
          initialProducts={[]}
          onSubmit={onSubmit}
          cancelHref={initialCustomer ? `/clients/${initialCustomer.id}` : LIST_HREF[kind]}
          submitting={createOrder.isPending || createInvoice.isPending}
        />
      )}
    </>
  );
}

export function OrderCreatePage() {
  return <DocumentCreatePage kind="order" />;
}

export function InvoiceCreatePage() {
  return <DocumentCreatePage kind="invoice" />;
}
