import { X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useMoney } from '@/shared/hooks/useMoney';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { formatDate, formatDateTime } from '@/shared/lib/format/date';
import { Button } from '@/shared/ui/Button';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { Skeleton } from '@/shared/ui/Skeleton';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { notify } from '@/shared/ui/toast';
import { useCancelPromise } from '../api/mutations';
import { useCollectionActions, useCustomerPromises } from '../api/queries';
import type { PaymentPromise } from '../api/types';
import { actionLabelKey, PROMISE_BADGE } from '../lib/collection-labels';

/** Promesses du client (en attente, tenues, non tenues), annulables avec motif. */
export function PromiseList({ customerId, canEdit }: { customerId: string; canEdit: boolean }) {
  const { t } = useTranslation('collections');
  const money = useMoney();
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const promises = useCustomerPromises(customerId);
  const cancel = useCancelPromise();
  const [target, setTarget] = useState<PaymentPromise | null>(null);
  const items = promises.data?.items ?? [];
  if (promises.isPending || items.length === 0) return null;

  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-md font-semibold text-text">{t('promise.listTitle')}</h3>
      <ul className="flex flex-col divide-y divide-border-subtle">
        {items.map((promise) => (
          <li key={promise.id} className="flex items-start justify-between gap-3 py-2">
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="font-semibold text-text tabular-nums">
                {t('promise.item', {
                  amount: money.format(promise.amount),
                  date: formatDate(promise.promisedDate),
                })}
              </span>
              {promise.paidAmount > 0 && (
                <span className="text-sm text-text-secondary tabular-nums">
                  {t('promise.paid', { amount: money.format(promise.paidAmount) })}
                </span>
              )}
              {promise.comment && <span className="text-sm text-text-secondary">{promise.comment}</span>}
            </span>
            <span className="flex shrink-0 items-center gap-1">
              <StatusBadge status={PROMISE_BADGE[promise.status]} />
              {canEdit && promise.status === 'PENDING' && (
                <Button
                  variant="ghost"
                  size="iconSm"
                  className="hover:text-danger-fg"
                  aria-label={t('promise.cancel')}
                  disabled={!online}
                  onClick={() => {
                    cancel.reset();
                    setTarget(promise);
                  }}
                >
                  <X aria-hidden className="size-4.5" strokeWidth={1.8} />
                </Button>
              )}
            </span>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={target !== null}
        onOpenChange={(next) => {
          if (!next) setTarget(null);
        }}
        title={target ? t('promise.confirm.title', { amount: money.format(target.amount) }) : ''}
        message={t('promise.confirm.message')}
        confirmLabel={t('promise.confirm.confirm')}
        tone="danger"
        requireReason
        pending={cancel.isPending}
        error={cancel.error ? getErrorMessage(cancel.error) : null}
        onConfirm={(reason) => {
          if (!target) return;
          cancel.mutate(
            { id: target.id, reason },
            {
              onSuccess: () => {
                notify.success(t('promise.cancelled'));
                setTarget(null);
              },
            },
          );
        }}
      />
    </section>
  );
}

/** Historique des actions de recouvrement du client (appel, relance, promesse, note), du plus récent. */
export function CollectionHistory({ customerId }: { customerId: string }) {
  const { t } = useTranslation('collections');
  const getErrorMessage = useErrorMessage();
  const [page, setPage] = useState(1);
  const actions = useCollectionActions(customerId, page);
  const items = actions.data?.items ?? [];
  const pageCount = actions.data ? Math.ceil(actions.data.total / actions.data.pageSize) : 1;

  let body;
  if (actions.isPending) body = <Skeleton className="h-16 w-full" />;
  else if (actions.isError && !actions.data) {
    body = (
      <p className="text-sm text-danger-fg">{`${t('history.error')} ${getErrorMessage(actions.error)}`}</p>
    );
  } else if (items.length === 0) body = <p className="text-sm text-text-secondary">{t('history.empty')}</p>;
  else {
    body = (
      <ol className="flex flex-col gap-3">
        {items.map((action) => (
          <li key={action.id} className="flex gap-3">
            <span aria-hidden className="mt-1.5 size-2 shrink-0 rounded-full bg-border-strong" />
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-sm font-semibold text-text">
                {t(actionLabelKey(action))}
                {action.invoice?.number && ` · ${t('history.invoice', { number: action.invoice.number })}`}
              </span>
              {action.message && (
                <span className="text-sm whitespace-pre-line text-text-secondary">{action.message}</span>
              )}
              {action.nextActionDate && (
                <span className="text-sm text-text-secondary">
                  {t('history.next', { date: formatDate(action.nextActionDate) })}
                  {action.nextActionNote ? ` : ${action.nextActionNote}` : ''}
                </span>
              )}
              <span className="text-xs text-text-secondary tabular-nums">
                {action.createdBy
                  ? t('history.meta', { date: formatDateTime(action.createdAt), user: action.createdBy })
                  : formatDateTime(action.createdAt)}
              </span>
            </div>
          </li>
        ))}
      </ol>
    );
  }

  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-md font-semibold text-text">{t('history.title')}</h3>
      {body}
      {pageCount > 1 && (
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="sm"
            disabled={page <= 1}
            onClick={() => {
              setPage((value) => value - 1);
            }}
          >
            {t('history.previous')}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={page >= pageCount}
            onClick={() => {
              setPage((value) => value + 1);
            }}
          >
            {t('history.older')}
          </Button>
        </div>
      )}
    </section>
  );
}
