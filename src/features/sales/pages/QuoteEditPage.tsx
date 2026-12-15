import { Lock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useCurrentUser } from '@/shared/auth/session';
import { useMoney } from '@/shared/hooks/useMoney';
import { BackLink } from '@/shared/ui/BackLink';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { Card } from '@/shared/ui/Card';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { FormSkeleton } from '@/shared/ui/FormSkeleton';
import { PageHeader } from '@/shared/ui/PageHeader';
import { PageTitle } from '@/shared/ui/PageTitle';
import { notify } from '@/shared/ui/toast';
import { useUpdateQuote } from '../api/mutations';
import { useCustomerOption, useProductsByIds, useQuote } from '../api/queries';
import type { ProductOption, Quote } from '../api/types';
import { DocumentNotFound } from '../components/DocumentNotFound';
import { DocumentEditorForm } from '../components/DocumentEditorForm';
import { isDocumentNotFound } from '../lib/document-errors';
import { type DocumentFormValues, quoteToFormValues, toUpdateQuotePayload } from '../schemas/document-schema';

function EditForm({ quote }: { quote: Quote }) {
  const { t } = useTranslation('sales');
  const navigate = useNavigate();
  const money = useMoney();
  const { company } = useCurrentUser();
  const update = useUpdateQuote(quote.id);
  const customer = useCustomerOption(quote.customer.id);
  const productIds = quote.lines.flatMap((line) => (line.productId ? [line.productId] : []));
  const products = useProductsByIds(productIds);
  // Un produit ou un client introuvable n'empêche pas la modification (affichage réduit)
  // Le formulaire garde le client et les produits du premier rendu : on les attend
  if (customer.isPending || products.some((query) => query.isPending)) return <FormSkeleton />;
  const initialProducts = products.flatMap((query): ProductOption[] => (query.data ? [query.data] : []));
  const detailHref = `/ventes/devis/${quote.id}`;

  const onSubmit = async (values: DocumentFormValues) => {
    const saved = await update.mutateAsync(toUpdateQuotePayload(values, money.decimals));
    notify.success(t('editor.kinds.quote.updated', { number: saved.number }));
    void navigate(detailHref, { replace: true });
  };

  return (
    <DocumentEditorForm
      kind="quote"
      mode="edit"
      defaultValues={quoteToFormValues(quote, money.decimals, company.vatSubject)}
      initialCustomer={
        customer.data ?? { ...quote.customer, phone: '', city: null, balance: 0, salesRep: quote.salesRep }
      }
      initialProducts={initialProducts}
      onSubmit={onSubmit}
      cancelHref={detailHref}
      submitting={update.isPending}
    />
  );
}

export default function QuoteEditPage() {
  const { t } = useTranslation('sales');
  const { id = '' } = useParams();
  const getErrorMessage = useErrorMessage();
  const quote = useQuote(id);
  const detailHref = `/ventes/devis/${id}`;
  const title = quote.data
    ? t('editor.kinds.quote.editTitle', { number: quote.data.number })
    : t('list.title');

  let content;
  if (quote.isPending) content = <FormSkeleton />;
  else if (isDocumentNotFound(quote.error)) {
    content = (
      <DocumentNotFound
        title={t('detail.notFound.title')}
        description={t('detail.notFound.description')}
        backLabel={t('detail.notFound.back')}
        backTo="/ventes/devis"
      />
    );
  } else if (quote.isError) {
    content = (
      <ErrorState
        title={t('detail.error')}
        message={getErrorMessage(quote.error)}
        onRetry={() => void quote.refetch()}
        retrying={quote.isRefetching}
      />
    );
  } else if (quote.data.status !== 'DRAFT') {
    content = (
      <Card>
        <EmptyState
          icon={Lock}
          title={t('editor.notEditable.title')}
          description={t('editor.notEditable.description')}
          action={
            <ButtonLink to={detailHref} variant="secondary">
              {t('editor.notEditable.back')}
            </ButtonLink>
          }
        />
      </Card>
    );
  } else {
    content = <EditForm quote={quote.data} />;
  }

  return (
    <>
      <PageTitle title={title} />
      <BackLink
        to={detailHref}
        label={quote.data ? t('detail.title', { number: quote.data.number }) : t('detail.back')}
      />
      <PageHeader title={title} />
      {content}
    </>
  );
}
