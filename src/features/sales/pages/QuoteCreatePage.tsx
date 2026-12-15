import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router';
import { useMoney } from '@/shared/hooks/useMoney';
import { todayIsoDate } from '@/shared/lib/format/date';
import { BackLink } from '@/shared/ui/BackLink';
import { FormSkeleton } from '@/shared/ui/FormSkeleton';
import { PageHeader } from '@/shared/ui/PageHeader';
import { PageTitle } from '@/shared/ui/PageTitle';
import { notify } from '@/shared/ui/toast';
import { useCreateQuote } from '../api/mutations';
import { useCustomerOption } from '../api/queries';
import { DocumentEditorForm } from '../components/DocumentEditorForm';
import {
  emptyDocumentValues,
  type DocumentFormValues,
  toCreateQuotePayload,
} from '../schemas/document-schema';

/** « Nouveau devis » : depuis la liste, ou depuis la fiche client (?client=<id>, client prérempli). */
export default function QuoteCreatePage() {
  const { t } = useTranslation('sales');
  const navigate = useNavigate();
  const money = useMoney();
  const [params] = useSearchParams();
  const customerId = params.get('client');
  const customer = useCustomerOption(customerId);
  const create = useCreateQuote();
  // Client introuvable ou inactif : on laisse choisir dans la liste
  const initialCustomer = customer.data?.isActive ? customer.data : null;
  // Requête désactivée sans client (?client= vide) : elle resterait « en attente » pour toujours
  const loading = Boolean(customerId) && customer.isPending;

  const onSubmit = async (values: DocumentFormValues) => {
    const quote = await create.mutateAsync(toCreateQuotePayload(values, money.decimals));
    notify.success(t('editor.kinds.quote.created', { number: quote.number }));
    void navigate(`/ventes/devis/${quote.id}`, { replace: true });
  };

  return (
    <>
      <PageTitle title={t('editor.kinds.quote.createTitle')} />
      <BackLink to="/ventes/devis" label={t('detail.back')} />
      <PageHeader title={t('editor.kinds.quote.createTitle')} />
      {/* Le formulaire garde le client du premier rendu : on attend celui de l'URL */}
      {loading ? (
        <FormSkeleton />
      ) : (
        <DocumentEditorForm
          kind="quote"
          key={initialCustomer?.id ?? 'new'}
          mode="create"
          defaultValues={{
            ...emptyDocumentValues(initialCustomer?.id ?? '', todayIsoDate()),
            salesRepId: initialCustomer?.salesRep?.id ?? '',
          }}
          initialCustomer={initialCustomer}
          initialProducts={[]}
          onSubmit={onSubmit}
          cancelHref={initialCustomer ? `/clients/${initialCustomer.id}` : '/ventes/devis'}
          submitting={create.isPending}
        />
      )}
    </>
  );
}
