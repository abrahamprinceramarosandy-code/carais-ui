import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { formatDate } from '@/shared/lib/format/date';
import { Alert } from '@/shared/ui/Alert';
import { BackLink } from '@/shared/ui/BackLink';
import { Card } from '@/shared/ui/Card';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PageTitle } from '@/shared/ui/PageTitle';
import { Skeleton } from '@/shared/ui/Skeleton';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { TextLink } from '@/shared/ui/TextLink';
import { useQuote } from '../api/queries';
import type { Quote } from '../api/types';
import { ActivityTimeline } from '@/shared/ui/ActivityTimeline';
import { NoBreakNumbers } from '@/shared/ui/NoBreakNumbers';
import { DocumentChain } from '../components/DocumentChain';
import { DocumentLinesTable } from '../components/DocumentLinesTable';
import { DocumentNotFound } from '../components/DocumentNotFound';
import { DocumentTotals } from '../components/DocumentTotals';
import { useQuoteActivityLabel } from '../hooks/useActivityLabels';
import { QuoteActions } from '../components/QuoteActions';
import { isDocumentNotFound } from '../lib/document-errors';
import { quoteBadge } from '../lib/quote-status';

function DetailSkeleton() {
  return (
    <div aria-busy className="flex flex-col gap-4">
      <Skeleton className="h-10 w-72" />
      <Skeleton className="h-28 w-full rounded-card" />
      <Skeleton className="h-64 w-full rounded-card" />
    </div>
  );
}

function InfoItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-sm text-text-secondary">{label}</dt>
      <dd className="text-md font-medium text-text">{children}</dd>
    </div>
  );
}

function QuoteBody({ quote }: { quote: Quote }) {
  const { t } = useTranslation('sales');
  const user = useCurrentUser();
  const canEdit = can(user.role, 'sales.edit');
  const canSeeCustomer = can(user.role, 'customers.view');
  const describeActivity = useQuoteActivityLabel();
  // TVA affichée si l'entreprise est assujettie, ou si le devis en porte (TVA figée à l'enregistrement)
  const showVat = user.company.vatSubject || quote.vatAmount > 0;

  const steps = [
    { label: t('detail.chain.quote', { number: quote.number }), current: true },
    ...(quote.salesOrder
      ? [
          {
            label: t('detail.chain.order', { number: quote.salesOrder.number }),
            to: `/ventes/commandes/${quote.salesOrder.id}`,
          },
        ]
      : []),
  ];

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-text md:text-title">
              <NoBreakNumbers text={t('detail.title', { number: quote.number })} />
            </h1>
            <StatusBadge status={quoteBadge(quote)} />
          </div>
          {/* Une seule étape : le titre suffit */}
          {steps.length > 1 && <DocumentChain label={t('detail.chain.label')} steps={steps} />}
        </div>
        <QuoteActions quote={quote} canEdit={canEdit} />
      </header>

      {quote.isExpired && quote.status === 'SENT' && <Alert tone="warning">{t('detail.expired')}</Alert>}
      {quote.status === 'REFUSED' && quote.cancelReason && (
        <Alert tone="info">{t('detail.refusedReason', { reason: quote.cancelReason })}</Alert>
      )}
      {quote.status === 'CANCELLED' && quote.cancelReason && (
        <Alert tone="info">{t('detail.cancelledReason', { reason: quote.cancelReason })}</Alert>
      )}
      {quote.salesOrder && (
        <Alert tone="success">
          {t('detail.converted', { number: quote.salesOrder.number })}{' '}
          <TextLink to={`/ventes/commandes/${quote.salesOrder.id}`}>{t('detail.openOrder')}</TextLink>
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3 xl:items-start">
        <div className="flex flex-col gap-5 xl:col-span-2">
          <Card className="p-4 md:p-6">
            <dl className="grid grid-cols-2 gap-5 md:grid-cols-3">
              <InfoItem label={t('detail.customer')}>
                {canSeeCustomer ? (
                  <Link
                    to={`/clients/${quote.customer.id}`}
                    className="text-text hover:text-brand hover:underline"
                  >
                    {quote.customer.name}
                  </Link>
                ) : (
                  quote.customer.name
                )}
              </InfoItem>
              <InfoItem label={t('detail.issueDate')}>
                <span className="tabular-nums">{formatDate(quote.issueDate)}</span>
              </InfoItem>
              <InfoItem label={t('detail.validUntil')}>
                <span className="tabular-nums">{quote.validUntil ? formatDate(quote.validUntil) : '—'}</span>
              </InfoItem>
              <InfoItem label={t('detail.salesRep')}>
                {quote.salesRep?.fullName ?? t('detail.noSalesRep')}
              </InfoItem>
              {quote.customerReference && (
                <InfoItem label={t('detail.customerReference')}>{quote.customerReference}</InfoItem>
              )}
            </dl>
          </Card>

          <Card className="overflow-hidden">
            <h2 className="px-4 pt-4 pb-2 text-base font-semibold text-text md:px-5 md:pt-5">
              {t('detail.lines.title')}
            </h2>
            <DocumentLinesTable lines={quote.lines} showVat={showVat} />
          </Card>

          <Card className="grid gap-5 p-4 md:grid-cols-2 md:p-6">
            <div className="flex flex-col gap-1">
              <h2 className="text-sm font-semibold text-text">{t('detail.notes')}</h2>
              <p className="text-sm whitespace-pre-line text-text-secondary">{quote.notes ?? '—'}</p>
            </div>
            <div className="flex flex-col gap-1">
              <h2 className="text-sm font-semibold text-text">{t('detail.terms')}</h2>
              <p className="text-sm whitespace-pre-line text-text-secondary">
                {quote.terms ?? t('detail.termsDefault')}
              </p>
            </div>
          </Card>
        </div>

        <div className="flex flex-col gap-5 xl:sticky xl:top-6">
          <DocumentTotals
            subtotal={quote.subtotal}
            discountAmount={quote.discountAmount}
            discountType={quote.discountType}
            discountValue={quote.discountValue}
            vatAmount={quote.vatAmount}
            total={quote.total}
            vatApplicable={showVat}
          />
          <Card className="p-4 md:p-5">
            <h2 className="mb-4 text-base font-semibold text-text">{t('detail.activity.title')}</h2>
            <ActivityTimeline activity={quote.activity} describe={describeActivity} />
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function QuoteDetailPage() {
  const { t } = useTranslation('sales');
  const { id = '' } = useParams();
  const getErrorMessage = useErrorMessage();
  const quote = useQuote(id);

  return (
    <>
      <PageTitle title={quote.data ? t('detail.title', { number: quote.data.number }) : t('list.title')} />
      <BackLink to="/ventes/devis" label={t('detail.back')} />
      {quote.isPending ? (
        <DetailSkeleton />
      ) : isDocumentNotFound(quote.error) ? (
        <DocumentNotFound
          title={t('detail.notFound.title')}
          description={t('detail.notFound.description')}
          backLabel={t('detail.notFound.back')}
          backTo="/ventes/devis"
        />
      ) : quote.isError ? (
        <ErrorState
          title={t('detail.error')}
          message={getErrorMessage(quote.error)}
          onRetry={() => void quote.refetch()}
          retrying={quote.isRefetching}
        />
      ) : (
        <QuoteBody quote={quote.data} />
      )}
    </>
  );
}
