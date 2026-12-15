import { Lock } from 'lucide-react';
import type { ReactNode } from 'react';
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
import { useUpdateInvoice, useUpdateOrder } from '../api/mutations';
import { useInvoice, useSalesOrder } from '../api/queries';
import type { Invoice, SalesOrder } from '../api/types';
import { DocumentEditLoader } from '../components/DocumentEditLoader';
import { DocumentNotFound } from '../components/DocumentNotFound';
import { isDocumentNotFound } from '../lib/document-errors';
import { invoiceActions, orderActions } from '../lib/document-status';
import {
  type DocumentFormValues,
  invoiceToFormValues,
  orderToFormValues,
  toUpdateInvoicePayload,
  toUpdateOrderPayload,
} from '../schemas/document-schema';

interface QueryLike<T> {
  data?: T;
  isPending: boolean;
  isError: boolean;
  error: unknown;
  isRefetching: boolean;
  refetch: () => unknown;
}

/** États communs : chargement, introuvable, erreur, document verrouillé, formulaire. */
function EditShell<T>({
  query,
  title,
  backTo,
  backLabel,
  listHref,
  notFound,
  errorTitle,
  locked,
  children,
}: {
  query: QueryLike<T>;
  title: string;
  backTo: string;
  backLabel: string;
  listHref: string;
  notFound: { title: string; description: string; back: string };
  errorTitle: string;
  locked: { when: (doc: T) => boolean; title: string; description: string; back: string };
  children: (doc: T) => ReactNode;
}) {
  const getErrorMessage = useErrorMessage();
  let content: ReactNode;
  if (query.isPending) content = <FormSkeleton />;
  else if (isDocumentNotFound(query.error)) {
    content = (
      <DocumentNotFound
        title={notFound.title}
        description={notFound.description}
        backLabel={notFound.back}
        backTo={listHref}
      />
    );
  } else if (query.isError || query.data === undefined) {
    content = (
      <ErrorState
        title={errorTitle}
        message={getErrorMessage(query.error)}
        onRetry={() => void query.refetch()}
        retrying={query.isRefetching}
      />
    );
  } else if (locked.when(query.data)) {
    content = (
      <Card>
        <EmptyState
          icon={Lock}
          title={locked.title}
          description={locked.description}
          action={
            <ButtonLink to={backTo} variant="secondary">
              {locked.back}
            </ButtonLink>
          }
        />
      </Card>
    );
  } else content = children(query.data);

  return (
    <>
      <PageTitle title={title} />
      <BackLink to={backTo} label={backLabel} />
      <PageHeader title={title} />
      {content}
    </>
  );
}

function OrderForm({ order }: { order: SalesOrder }) {
  const { t } = useTranslation('sales');
  const navigate = useNavigate();
  const money = useMoney();
  const { company } = useCurrentUser();
  const update = useUpdateOrder(order.id);
  const detailHref = `/ventes/commandes/${order.id}`;
  const onSubmit = async (values: DocumentFormValues) => {
    const saved = await update.mutateAsync(toUpdateOrderPayload(values, money.decimals));
    notify.success(t('editor.kinds.order.updated', { number: saved.number }));
    void navigate(detailHref, { replace: true });
  };
  return (
    <DocumentEditLoader
      kind="order"
      document={order}
      defaultValues={orderToFormValues(order, money.decimals, company.vatSubject)}
      onSubmit={onSubmit}
      cancelHref={detailHref}
      submitting={update.isPending}
    />
  );
}

export function OrderEditPage() {
  const { t } = useTranslation('sales');
  const { id = '' } = useParams();
  const order = useSalesOrder(id);
  const number = order.data?.number ?? '';
  return (
    <EditShell
      query={order}
      title={order.data ? t('editor.kinds.order.editTitle', { number }) : t('orders.list.title')}
      backTo={`/ventes/commandes/${id}`}
      backLabel={order.data ? t('order.title', { number }) : t('orders.list.title')}
      listHref="/ventes/commandes"
      notFound={{
        title: t('order.notFound.title'),
        description: t('order.notFound.description'),
        back: t('order.notFound.back'),
      }}
      errorTitle={t('order.error')}
      locked={{
        // La facture n'empêche pas la modification côté API : seul un BL la bloque
        when: (doc) => !orderActions(doc, 'none').edit,
        title: t('editor.locked.title'),
        description: t('orders.detail.lockedByDelivery'),
        back: t('editor.locked.back'),
      }}
    >
      {(doc) => <OrderForm order={doc} />}
    </EditShell>
  );
}

function InvoiceForm({ invoice }: { invoice: Invoice }) {
  const { t } = useTranslation('sales');
  const navigate = useNavigate();
  const money = useMoney();
  const { company } = useCurrentUser();
  const update = useUpdateInvoice(invoice.id);
  const detailHref = `/ventes/factures/${invoice.id}`;
  const onSubmit = async (values: DocumentFormValues) => {
    await update.mutateAsync(toUpdateInvoicePayload(values, money.decimals));
    notify.success(t('editor.kinds.invoice.updated'));
    void navigate(detailHref, { replace: true });
  };
  return (
    <DocumentEditLoader
      kind="invoice"
      document={invoice}
      defaultValues={invoiceToFormValues(invoice, money.decimals, company.vatSubject)}
      onSubmit={onSubmit}
      cancelHref={detailHref}
      submitting={update.isPending}
    />
  );
}

export function InvoiceEditPage() {
  const { t } = useTranslation('sales');
  const { id = '' } = useParams();
  const invoice = useInvoice(id);
  return (
    <EditShell
      query={invoice}
      title={t('editor.kinds.invoice.editTitle')}
      backTo={`/ventes/factures/${id}`}
      backLabel={
        invoice.data?.number
          ? t('invoices.detail.title', { number: invoice.data.number })
          : t('invoices.detail.draftTitle')
      }
      listHref="/ventes/factures"
      notFound={{
        title: t('invoices.detail.notFound.title'),
        description: t('invoices.detail.notFound.description'),
        back: t('invoices.detail.notFound.back'),
      }}
      errorTitle={t('invoices.detail.error')}
      locked={{
        when: (doc) => !invoiceActions(doc).edit,
        title: t('editor.locked.title'),
        description: t('invoices.detail.draftHint'),
        back: t('editor.locked.back'),
      }}
    >
      {(doc) => <InvoiceForm invoice={doc} />}
    </EditShell>
  );
}
