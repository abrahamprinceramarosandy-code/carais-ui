import { PackageCheck, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { ApiError } from '@/shared/api/errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { formatDate } from '@/shared/lib/format/date';
import { formatQuantity, formatQuantityWithUnit } from '@/shared/lib/format/quantity';
import { ActivityTimeline } from '@/shared/ui/ActivityTimeline';
import { Alert } from '@/shared/ui/Alert';
import { BackLink } from '@/shared/ui/BackLink';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { Card } from '@/shared/ui/Card';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { DataTable } from '@/shared/ui/DataTable';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PageTitle } from '@/shared/ui/PageTitle';
import { type RowAction, RowActions } from '@/shared/ui/RowActions';
import { Skeleton } from '@/shared/ui/Skeleton';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { RECEIPT_BADGE } from '@/shared/ui/status/purchase-status';
import { TextLink } from '@/shared/ui/TextLink';
import { notify } from '@/shared/ui/toast';
import { NoBreakNumbers } from '@/shared/ui/NoBreakNumbers';
import { useDeleteGoodsReceipt, useValidateGoodsReceipt } from '../api/mutations';
import { useGoodsReceipt } from '../api/queries';
import type { GoodsReceiptDetail } from '../api/types';
import { PurchaseNotFound } from '../components/PurchaseNotFound';
import { usePurchaseActivity } from '../hooks/usePurchaseActivity';
import { receiptActions, receiptControl } from '../lib/purchase-status';

function ControlBadge({ expected, received }: { expected: number; received: number }) {
  const control = receiptControl(expected, received);
  if (control.kind === 'complete') return <StatusBadge status="receiptComplete" />;
  return (
    <StatusBadge
      status={control.kind === 'missing' ? 'receiptMissing' : 'receiptSurplus'}
      detail={formatQuantity(control.quantity)}
    />
  );
}

function ReceiptDetail({ receipt }: { receipt: GoodsReceiptDetail }) {
  const { t } = useTranslation('purchases');
  const navigate = useNavigate();
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const { role } = useCurrentUser();
  const validate = useValidateGoodsReceipt();
  const remove = useDeleteGoodsReceipt();
  const [dialog, setDialog] = useState<'validate' | 'remove' | null>(null);
  const allowed = can(role, 'purchases.receive')
    ? receiptActions(receipt.status)
    : receiptActions('VALIDATED');
  const describe = usePurchaseActivity((status) => status);
  const { number } = receipt;
  const busy = !online || validate.isPending || remove.isPending;

  const validatedLine = receipt.validatedAt
    ? receipt.validatedBy
      ? t('receipts.detail.validatedBy', { date: formatDate(receipt.validatedAt), user: receipt.validatedBy })
      : t('receipts.detail.validatedOn', { date: formatDate(receipt.validatedAt) })
    : null;

  const menu: RowAction[] = allowed.remove
    ? [
        {
          id: 'remove',
          label: t('receipts.detail.remove'),
          icon: Trash2,
          danger: true,
          disabled: busy,
          onSelect: () => {
            remove.reset();
            setDialog('remove');
          },
        },
      ]
    : [];

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-4 p-4 md:p-6 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-text">
              <NoBreakNumbers text={t('receipts.detail.title', { number })} />
            </h1>
            <StatusBadge status={RECEIPT_BADGE[receipt.status]} />
          </div>
          <p className="text-md font-semibold text-text">{receipt.supplier.name}</p>
          <p className="text-sm text-text-secondary tabular-nums">
            {t('receipts.detail.receivedOn', { date: formatDate(receipt.receivedDate) })}
            {' · '}
            <TextLink to={`/achats/bons-de-commande/${receipt.purchaseOrder.id}`}>
              {t('receipts.detail.order', { number: receipt.purchaseOrder.number })}
            </TextLink>
          </p>
          {validatedLine && <p className="text-sm text-text-secondary">{validatedLine}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {allowed.validate && (
            <Button
              disabled={busy}
              onClick={() => {
                validate.reset();
                setDialog('validate');
              }}
            >
              <PackageCheck aria-hidden className="size-4.5" strokeWidth={1.8} />
              {t('receipts.detail.validate')}
            </Button>
          )}
          {allowed.edit && (
            <ButtonLink
              to={`/achats/receptions/${receipt.id}/modifier`}
              variant="secondary"
              disabled={!online}
            >
              <Pencil aria-hidden className="size-4.5" strokeWidth={1.8} />
              {t('receipts.detail.edit')}
            </ButtonLink>
          )}
          <RowActions label={t('orders.actions.label')} actions={menu} />
        </div>
      </Card>

      {receipt.status === 'DRAFT' && <Alert tone="info">{t('receipts.detail.draftHint')}</Alert>}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <Card className="overflow-hidden xl:col-span-3">
          <h2 className="border-b border-border-subtle px-4 py-3 text-md font-semibold text-text md:px-6">
            {t('receipts.detail.lines')}
          </h2>
          <DataTable
            caption={t('receipts.detail.linesCaption', { number })}
            rows={receipt.lines}
            getRowId={(line) => line.id}
            columns={[
              {
                id: 'product',
                header: t('receipts.detail.columns.product'),
                cell: (line) => (
                  <span className="flex flex-col">
                    <span className="font-semibold text-text">{line.product.name}</span>
                    {line.discrepancyNote && (
                      <span className="text-xs text-text-secondary">{line.discrepancyNote}</span>
                    )}
                  </span>
                ),
              },
              {
                id: 'expected',
                header: t('receipts.detail.columns.expected'),
                align: 'right',
                cell: (line) => (
                  <span className="tabular-nums">
                    {formatQuantityWithUnit(line.quantityExpected, line.product.unit)}
                  </span>
                ),
              },
              {
                id: 'received',
                header: t('receipts.detail.columns.received'),
                align: 'right',
                cell: (line) => (
                  <span className="font-semibold tabular-nums">
                    {formatQuantityWithUnit(line.quantityReceived, line.product.unit)}
                  </span>
                ),
              },
              {
                id: 'control',
                header: t('receipts.detail.columns.control'),
                cell: (line) => (
                  <ControlBadge expected={line.quantityExpected} received={line.quantityReceived} />
                ),
              },
            ]}
            renderCard={(line) => (
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="font-semibold text-text">{line.product.name}</span>
                  <span className="text-xs text-text-secondary tabular-nums">
                    {formatQuantity(line.quantityReceived)} /{' '}
                    {formatQuantityWithUnit(line.quantityExpected, line.product.unit)}
                  </span>
                </div>
                <ControlBadge expected={line.quantityExpected} received={line.quantityReceived} />
              </div>
            )}
          />
          {receipt.notes && (
            <div className="flex flex-col gap-1 border-t border-border-subtle px-4 py-3 md:px-6">
              <span className="text-xs font-medium text-text-secondary">{t('receipts.detail.notes')}</span>
              <p className="text-sm whitespace-pre-line text-text">{receipt.notes}</p>
            </div>
          )}
        </Card>
        <Card className="h-fit overflow-hidden xl:col-span-2">
          <h2 className="border-b border-border-subtle px-4 py-3 text-md font-semibold text-text md:px-6">
            {t('receipts.detail.activity')}
          </h2>
          <div className="p-4 md:p-6">
            <ActivityTimeline activity={receipt.activity} describe={describe} />
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={dialog !== null}
        onOpenChange={(open) => {
          if (!open) setDialog(null);
        }}
        title={
          dialog === 'remove'
            ? t('receipts.detail.confirmRemove.title', { number })
            : t('receipts.form.confirm.title')
        }
        message={
          dialog === 'remove'
            ? t('receipts.detail.confirmRemove.message')
            : t('receipts.form.confirm.message')
        }
        confirmLabel={
          dialog === 'remove'
            ? t('receipts.detail.confirmRemove.confirm')
            : t('receipts.form.confirm.confirm')
        }
        tone={dialog === 'remove' ? 'danger' : 'primary'}
        pending={validate.isPending || remove.isPending}
        error={
          dialog === 'remove'
            ? remove.error
              ? getErrorMessage(remove.error)
              : null
            : validate.error
              ? getErrorMessage(validate.error)
              : null
        }
        onConfirm={() => {
          if (dialog === 'remove') {
            remove.mutate(receipt.id, {
              onSuccess: () => {
                notify.success(t('receipts.detail.removed'));
                void navigate(`/achats/bons-de-commande/${receipt.purchaseOrder.id}`, { replace: true });
              },
            });
          } else {
            validate.mutate(receipt.id, {
              onSuccess: () => {
                notify.success(t('receipts.form.validated', { number }));
                setDialog(null);
              },
            });
          }
        }}
      />
    </div>
  );
}

export default function GoodsReceiptDetailPage() {
  const { t } = useTranslation('purchases');
  const { id = '' } = useParams();
  const getErrorMessage = useErrorMessage();
  const receipt = useGoodsReceipt(id);

  if (receipt.error instanceof ApiError && receipt.error.status === 404) {
    return (
      <PurchaseNotFound
        title={t('receipts.detail.notFound')}
        backTo="/achats/receptions"
        backLabel={t('receipts.detail.back')}
      />
    );
  }

  return (
    <>
      <PageTitle
        title={
          receipt.data
            ? t('receipts.detail.title', { number: receipt.data.number })
            : t('receipts.list.title')
        }
      />
      <BackLink to="/achats/receptions" label={t('receipts.detail.back')} />
      {receipt.isPending ? (
        <div aria-busy className="flex flex-col gap-4">
          <Skeleton className="h-28 w-full rounded-card" />
          <Skeleton className="h-64 w-full rounded-card" />
        </div>
      ) : receipt.isError ? (
        <ErrorState
          title={t('receipts.detail.error')}
          message={getErrorMessage(receipt.error)}
          onRetry={() => void receipt.refetch()}
          retrying={receipt.isRefetching}
        />
      ) : (
        <ReceiptDetail receipt={receipt.data} />
      )}
    </>
  );
}
