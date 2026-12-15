import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { formatDate, formatDateTime } from '@/shared/lib/format/date';
import { formatQuantity, formatQuantityWithUnit } from '@/shared/lib/format/quantity';
import { Alert } from '@/shared/ui/Alert';
import { BackLink } from '@/shared/ui/BackLink';
import { Card } from '@/shared/ui/Card';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PageTitle } from '@/shared/ui/PageTitle';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { NoBreakNumbers } from '@/shared/ui/NoBreakNumbers';
import { useDeliveryNote } from '../api/queries';
import type { DeliveryNote, DeliveryNoteLine } from '../api/types';
import { DeliveryNoteActions } from '../components/DeliveryNoteActions';
import { DocumentChain } from '../components/DocumentChain';
import { ActivityCard, CustomerLink, DetailSkeleton, InfoItem } from '../components/DocumentDetailParts';
import { DocumentNotFound } from '../components/DocumentNotFound';
import { useDeliveryActivityLabel } from '../hooks/useActivityLabels';
import { isDocumentNotFound } from '../lib/document-errors';
import { DELIVERY_BADGE } from '../lib/document-status';

const quantity = (line: DeliveryNoteLine, value: number) =>
  line.unitLabel ? formatQuantityWithUnit(value, line.unitLabel) : formatQuantity(value);

function LinesTable({ note }: { note: DeliveryNote }) {
  const { t } = useTranslation('sales');
  // Le stock disponible n'a de sens qu'avant la sortie de stock
  const showStock = note.status === 'PREPARED';
  const th = 'h-11 px-3 text-xs font-semibold whitespace-nowrap text-text-secondary first:pl-5 last:pr-5';
  const td = 'px-3 py-3 align-top first:pl-5 last:pr-5';
  const short = (line: DeliveryNoteLine) =>
    showStock && line.availableStock != null && line.quantity > line.availableStock;

  return (
    <>
      <ul className="divide-y divide-border-subtle md:hidden">
        {note.lines.map((line) => (
          <li key={line.id} className="flex items-start justify-between gap-3 px-4 py-3">
            <span className="flex flex-col gap-0.5">
              <span className="font-semibold text-text">{line.description}</span>
              {showStock && line.availableStock != null && (
                <span className={short(line) ? 'text-sm text-warning-fg' : 'text-sm text-text-secondary'}>
                  {`${t('deliveries.detail.lines.stock')} ${quantity(line, line.availableStock)}`}
                </span>
              )}
            </span>
            <span className="shrink-0 font-semibold text-text tabular-nums">
              {quantity(line, line.quantity)}
            </span>
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">{t('deliveries.detail.lines.caption')}</caption>
          <thead>
            <tr className="border-b border-border-subtle text-left">
              <th scope="col" className={th}>
                {t('deliveries.detail.lines.description')}
              </th>
              <th scope="col" className={`${th} text-right`}>
                {t('deliveries.detail.lines.quantity')}
              </th>
              {showStock && (
                <th scope="col" className={`${th} text-right`}>
                  {t('deliveries.detail.lines.stock')}
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {note.lines.map((line) => (
              <tr key={line.id} className="border-b border-border-subtle last:border-b-0">
                <td className={`${td} font-medium text-text`}>{line.description}</td>
                <td className={`${td} text-right font-semibold whitespace-nowrap tabular-nums`}>
                  {quantity(line, line.quantity)}
                </td>
                {showStock && (
                  <td
                    className={`${td} text-right whitespace-nowrap tabular-nums ${short(line) ? 'font-semibold text-warning-fg' : 'text-text-secondary'}`}
                  >
                    {line.availableStock == null ? '—' : quantity(line, line.availableStock)}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function NoteBody({ note }: { note: DeliveryNote }) {
  const { t } = useTranslation('sales');
  const { role } = useCurrentUser();
  const describe = useDeliveryActivityLabel();
  const canSeeOrder = can(role, 'orders.view');
  const stockShort =
    note.status === 'PREPARED' &&
    note.lines.some((line) => line.availableStock != null && line.quantity > line.availableStock);
  const steps = [
    ...(note.salesOrder
      ? [
          {
            label: t('detail.chain.order', { number: note.salesOrder.number }),
            to: `/ventes/commandes/${note.salesOrder.id}`,
          },
        ]
      : []),
    { label: t('deliveries.detail.title', { number: note.number }), current: true },
  ];

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-text md:text-title">
              <NoBreakNumbers text={t('deliveries.detail.title', { number: note.number })} />
            </h1>
            <StatusBadge status={DELIVERY_BADGE[note.status]} />
          </div>
          {steps.length > 1 && <DocumentChain label={t('detail.chain.label')} steps={steps} />}
        </div>
        <DeliveryNoteActions note={note} />
      </header>

      {note.status === 'CANCELLED' && note.cancelReason && (
        <Alert tone="info">{t('deliveries.detail.cancelledReason', { reason: note.cancelReason })}</Alert>
      )}
      {stockShort && <Alert tone="warning">{t('deliveries.detail.stockLow')}</Alert>}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3 xl:items-start">
        <div className="flex flex-col gap-5 xl:col-span-2">
          <Card className="p-4 md:p-6">
            <dl className="grid grid-cols-2 gap-5 md:grid-cols-3">
              <InfoItem label={t('deliveries.detail.customer')}>
                <CustomerLink customer={note.customer} />
              </InfoItem>
              <InfoItem label={t('deliveries.detail.order')}>
                {note.salesOrder ? (
                  canSeeOrder ? (
                    <Link
                      to={`/ventes/commandes/${note.salesOrder.id}`}
                      className="text-text tabular-nums hover:text-brand hover:underline"
                    >
                      {note.salesOrder.number}
                    </Link>
                  ) : (
                    note.salesOrder.number
                  )
                ) : (
                  t('deliveries.list.noOrder')
                )}
              </InfoItem>
              <InfoItem label={t('deliveries.detail.deliveryDate')}>
                <span className="tabular-nums">{formatDate(note.deliveryDate)}</span>
              </InfoItem>
              {note.deliveredAt && (
                <InfoItem label={t('deliveries.detail.deliveredAt')}>
                  <span className="tabular-nums">{formatDateTime(note.deliveredAt)}</span>
                </InfoItem>
              )}
              {note.validatedBy && (
                <InfoItem label={t('deliveries.detail.validatedBy')}>{note.validatedBy.fullName}</InfoItem>
              )}
            </dl>
          </Card>
          <Card className="overflow-hidden">
            <h2 className="px-4 pt-4 pb-2 text-base font-semibold text-text md:px-5 md:pt-5">
              {t('deliveries.detail.lines.title')}
            </h2>
            <LinesTable note={note} />
          </Card>
          {note.notes && (
            <Card className="flex flex-col gap-1 p-4 md:p-6">
              <h2 className="text-sm font-semibold text-text">{t('deliveries.detail.notes')}</h2>
              <p className="text-sm whitespace-pre-line text-text-secondary">{note.notes}</p>
            </Card>
          )}
          <p className="text-sm text-text-secondary">{t('deliveries.detail.signature')}</p>
        </div>
        <div className="flex flex-col gap-5 xl:sticky xl:top-6">
          <ActivityCard activity={note.activity} describe={describe} />
        </div>
      </div>
    </div>
  );
}

export default function DeliveryNoteDetailPage() {
  const { t } = useTranslation('sales');
  const { id = '' } = useParams();
  const getErrorMessage = useErrorMessage();
  const note = useDeliveryNote(id);

  return (
    <>
      <PageTitle
        title={
          note.data ? t('deliveries.detail.title', { number: note.data.number }) : t('deliveries.list.title')
        }
      />
      <BackLink to="/ventes/livraisons" label={t('deliveries.detail.back')} />
      {note.isPending ? (
        <DetailSkeleton />
      ) : isDocumentNotFound(note.error) ? (
        <DocumentNotFound
          title={t('deliveries.detail.notFound.title')}
          description={t('deliveries.detail.notFound.description')}
          backLabel={t('deliveries.detail.notFound.back')}
          backTo="/ventes/livraisons"
        />
      ) : note.isError ? (
        <ErrorState
          title={t('deliveries.detail.error')}
          message={getErrorMessage(note.error)}
          onRetry={() => void note.refetch()}
          retrying={note.isRefetching}
        />
      ) : (
        <NoteBody note={note.data} />
      )}
    </>
  );
}
