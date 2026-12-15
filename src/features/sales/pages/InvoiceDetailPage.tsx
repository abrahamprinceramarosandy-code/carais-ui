import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useCurrentUser } from '@/shared/auth/session';
import { useMoney } from '@/shared/hooks/useMoney';
import { formatDate } from '@/shared/lib/format/date';
import { Alert } from '@/shared/ui/Alert';
import { BackLink } from '@/shared/ui/BackLink';
import { Card } from '@/shared/ui/Card';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PageTitle } from '@/shared/ui/PageTitle';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { NoBreakNumbers } from '@/shared/ui/NoBreakNumbers';
import { useInvoice } from '../api/queries';
import type { Invoice } from '../api/types';
import { DocumentChain } from '../components/DocumentChain';
import {
  ActivityCard,
  CustomerLink,
  DetailSkeleton,
  InfoItem,
  LinkedDocuments,
} from '../components/DocumentDetailParts';
import { DocumentLinesTable } from '../components/DocumentLinesTable';
import { DocumentNotFound } from '../components/DocumentNotFound';
import { DocumentTotals } from '../components/DocumentTotals';
import { InvoiceActions } from '../components/InvoiceActions';
import { InvoicePayments } from '../components/InvoicePayments';
import { useInvoiceActivityLabel } from '../hooks/useActivityLabels';
import { isDocumentNotFound } from '../lib/document-errors';
import { DELIVERY_BADGE, invoiceBadge } from '../lib/document-status';

function InvoiceBody({ invoice }: { invoice: Invoice }) {
  const { t } = useTranslation('sales');
  const money = useMoney();
  const { company } = useCurrentUser();
  const describe = useInvoiceActivityLabel();
  const showVat = company.vatSubject || invoice.vatAmount > 0;
  const title = invoice.number
    ? t('invoices.detail.title', { number: invoice.number })
    : t('invoices.detail.draftTitle');
  const open = invoice.status === 'ISSUED' || invoice.status === 'PARTIALLY_PAID';
  const steps = [
    ...(invoice.quote
      ? [
          {
            label: t('detail.chain.quote', { number: invoice.quote.number }),
            to: `/ventes/devis/${invoice.quote.id}`,
          },
        ]
      : []),
    ...(invoice.salesOrder
      ? [
          {
            label: t('detail.chain.order', { number: invoice.salesOrder.number }),
            to: `/ventes/commandes/${invoice.salesOrder.id}`,
          },
        ]
      : []),
    { label: title, current: true },
  ];

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-text md:text-title">
              <NoBreakNumbers text={title} />
            </h1>
            <StatusBadge status={invoiceBadge(invoice)} />
          </div>
          {steps.length > 1 && <DocumentChain label={t('detail.chain.label')} steps={steps} />}
        </div>
        <InvoiceActions invoice={invoice} />
      </header>

      {invoice.status === 'DRAFT' && <Alert tone="info">{t('invoices.detail.draftHint')}</Alert>}
      {open && invoice.isOverdue && (
        <Alert tone="danger">
          {t('invoices.detail.overdue', {
            count: invoice.daysOverdue,
            amount: money.format(invoice.balanceDue),
          })}
        </Alert>
      )}
      {invoice.status === 'PAID' && invoice.paidAt && (
        <Alert tone="success">{t('invoices.detail.paid', { date: formatDate(invoice.paidAt) })}</Alert>
      )}
      {invoice.status === 'CANCELLED' && invoice.cancelReason && (
        <Alert tone="info">{t('invoices.detail.cancelledReason', { reason: invoice.cancelReason })}</Alert>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3 xl:items-start">
        <div className="flex flex-col gap-5 xl:col-span-2">
          <Card className="p-4 md:p-6">
            <dl className="grid grid-cols-2 gap-5 md:grid-cols-3">
              <InfoItem label={t('invoices.detail.customer')}>
                <CustomerLink customer={invoice.customer} />
              </InfoItem>
              <InfoItem label={t('invoices.detail.issueDate')}>
                <span className="tabular-nums">{formatDate(invoice.issueDate)}</span>
              </InfoItem>
              <InfoItem label={t('invoices.detail.dueDate')}>
                <span className="tabular-nums">{formatDate(invoice.dueDate)}</span>
              </InfoItem>
              <InfoItem label={t('invoices.detail.salesRep')}>
                {invoice.salesRep?.fullName ?? t('detail.noSalesRep')}
              </InfoItem>
              {invoice.customerReference && (
                <InfoItem label={t('invoices.detail.customerReference')}>
                  {invoice.customerReference}
                </InfoItem>
              )}
            </dl>
          </Card>
          <Card className="overflow-hidden">
            <h2 className="px-4 pt-4 pb-2 text-base font-semibold text-text md:px-5 md:pt-5">
              {t('detail.lines.title')}
            </h2>
            <DocumentLinesTable lines={invoice.lines} showVat={showVat} />
          </Card>
          <Card className="grid gap-5 p-4 md:grid-cols-2 md:p-6">
            <div className="flex flex-col gap-1">
              <h2 className="text-sm font-semibold text-text">{t('detail.notes')}</h2>
              <p className="text-sm whitespace-pre-line text-text-secondary">{invoice.notes ?? '—'}</p>
            </div>
            <div className="flex flex-col gap-1">
              <h2 className="text-sm font-semibold text-text">{t('detail.terms')}</h2>
              <p className="text-sm whitespace-pre-line text-text-secondary">
                {invoice.terms ?? t('detail.termsDefault')}
              </p>
            </div>
          </Card>
        </div>
        <div className="flex flex-col gap-5 xl:sticky xl:top-6">
          <DocumentTotals
            subtotal={invoice.subtotal}
            discountAmount={invoice.discountAmount}
            discountType={invoice.discountType}
            discountValue={invoice.discountValue}
            vatAmount={invoice.vatAmount}
            total={invoice.total}
            vatApplicable={showVat}
          />
          {invoice.status !== 'DRAFT' && <InvoicePayments invoice={invoice} />}
          {invoice.deliveryNotes.length > 0 && (
            <LinkedDocuments
              title={t('invoices.detail.deliveries')}
              empty=""
              documents={invoice.deliveryNotes.map((note) => ({
                id: note.id,
                label: note.number,
                to: `/ventes/livraisons/${note.id}`,
                date: note.deliveryDate,
                badge: DELIVERY_BADGE[note.status],
              }))}
            />
          )}
          <ActivityCard activity={invoice.activity} describe={describe} />
        </div>
      </div>
    </div>
  );
}

export default function InvoiceDetailPage() {
  const { t } = useTranslation('sales');
  const { id = '' } = useParams();
  const getErrorMessage = useErrorMessage();
  const invoice = useInvoice(id);
  const title = invoice.data
    ? invoice.data.number
      ? t('invoices.detail.title', { number: invoice.data.number })
      : t('invoices.detail.draftTitle')
    : t('invoices.list.title');

  return (
    <>
      <PageTitle title={title} />
      <BackLink to="/ventes/factures" label={t('invoices.detail.back')} />
      {invoice.isPending ? (
        <DetailSkeleton />
      ) : isDocumentNotFound(invoice.error) ? (
        <DocumentNotFound
          title={t('invoices.detail.notFound.title')}
          description={t('invoices.detail.notFound.description')}
          backLabel={t('invoices.detail.notFound.back')}
          backTo="/ventes/factures"
        />
      ) : invoice.isError ? (
        <ErrorState
          title={t('invoices.detail.error')}
          message={getErrorMessage(invoice.error)}
          onRetry={() => void invoice.refetch()}
          retrying={invoice.isRefetching}
        />
      ) : (
        <InvoiceBody invoice={invoice.data} />
      )}
    </>
  );
}
