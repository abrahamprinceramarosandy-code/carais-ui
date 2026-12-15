import { CircleCheck, Info } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { ApiError } from '@/shared/api/errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { Alert } from '@/shared/ui/Alert';
import { BackLink } from '@/shared/ui/BackLink';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PageTitle } from '@/shared/ui/PageTitle';
import { Skeleton } from '@/shared/ui/Skeleton';
import { notify } from '@/shared/ui/toast';
import { useCancelInventory, useValidateInventory } from '../api/mutations';
import { useInventory } from '../api/queries';
import { InventoryCountingCard } from '../components/InventoryCountingCard';
import { InventoryDiscrepancies } from '../components/InventoryDiscrepancies';
import { InventoryHeader } from '../components/InventoryHeader';
import { InventoryNotFound } from '../components/InventoryNotFound';
import { InventoryProgressCard } from '../components/InventoryProgressCard';
import { useInventoryCounting } from '../hooks/useInventoryCounting';
import { canValidate, inventoryProgress } from '../lib/inventory';

function DetailSkeleton() {
  return (
    <div aria-busy className="flex flex-col gap-4">
      <Skeleton className="h-20 w-full rounded-card" />
      <Skeleton className="h-20 w-full rounded-card" />
      <Skeleton className="h-80 w-full rounded-card" />
    </div>
  );
}

export default function InventoryDetailPage() {
  const { t } = useTranslation('stock');
  const { id = '' } = useParams();
  const user = useCurrentUser();
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const inventory = useInventory(id);
  const counting = useInventoryCounting(id);
  const validate = useValidateInventory(id);
  const cancel = useCancelInventory(id);
  const [confirm, setConfirm] = useState<'validate' | 'cancel' | null>(null);

  if (inventory.error instanceof ApiError && inventory.error.status === 404) return <InventoryNotFound />;

  const canCount = can(user.role, 'stock.edit');
  const canAdminister = can(user.role, 'inventory.validate');

  let content;
  if (inventory.isPending) {
    content = <DetailSkeleton />;
  } else if (inventory.isError) {
    content = (
      <ErrorState
        title={t('inventory.detail.error')}
        message={getErrorMessage(inventory.error)}
        onRetry={() => void inventory.refetch()}
        retrying={inventory.isRefetching}
      />
    );
  } else {
    const data = inventory.data;
    const inProgress = data.status === 'IN_PROGRESS';
    const readOnly = !inProgress || !canCount;
    const editable = !readOnly && online;
    const ready = canValidate(data.lines);
    const progress = inventoryProgress(data.lines);

    content = (
      <>
        <PageTitle title={t('inventory.detail.title', { number: data.number })} />
        <InventoryHeader
          inventory={data}
          canCancel={inProgress && canAdminister}
          onCancel={() => {
            cancel.reset();
            setConfirm('cancel');
          }}
        />
        {data.status === 'VALIDATED' && (
          <Alert tone="success" className="mb-4">
            {t('inventory.detail.readOnlyValidated')}
          </Alert>
        )}
        {data.status === 'CANCELLED' && (
          <Alert tone="info" className="mb-4">
            {t('inventory.detail.readOnlyCancelled')}
            {data.cancelReason && ` ${t('inventory.detail.cancelledReason', { reason: data.cancelReason })}`}
          </Alert>
        )}
        <div className="flex flex-col gap-4">
          <InventoryProgressCard
            counted={progress.counted}
            total={progress.total}
            remaining={progress.remaining}
          />
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <InventoryCountingCard
              lines={data.lines}
              readOnly={readOnly}
              editable={editable}
              savingIds={counting.savingIds}
              errors={counting.errors}
              onCommit={counting.onCommit}
            />

            <Card className="flex flex-col gap-4 self-start p-4 md:p-5">
              <h2 className="text-base font-semibold text-text">
                {t('inventory.detail.discrepancies.title')}
              </h2>
              <InventoryDiscrepancies
                lines={data.lines}
                readOnly={readOnly}
                editable={editable}
                savingIds={counting.savingIds}
                errors={counting.errors}
                onReason={counting.onReason}
              />
              {inProgress && (
                <div className="flex flex-col gap-3 border-t border-border-subtle pt-4">
                  {canAdminister ? (
                    <>
                      <Button
                        fullWidth
                        disabled={!online || !ready || counting.savingIds.size > 0}
                        onClick={() => {
                          validate.reset();
                          setConfirm('validate');
                        }}
                      >
                        <CircleCheck aria-hidden className="size-4.5" strokeWidth={2} />
                        {t('inventory.detail.validate')}
                      </Button>
                      <p className="text-xs text-text-secondary">
                        {ready
                          ? t('inventory.detail.validateReady')
                          : progress.remaining === 0
                            ? t('inventory.detail.validateMissingReasons', { count: progress.missingReasons })
                            : t('inventory.detail.validateHint')}
                      </p>
                    </>
                  ) : (
                    <p className="flex items-start gap-2 text-sm text-text-secondary">
                      <Info aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={2} />
                      {t('inventory.detail.validateAdminOnly')}
                    </p>
                  )}
                </div>
              )}
            </Card>
          </div>
        </div>

        <ConfirmDialog
          open={confirm === 'validate'}
          onOpenChange={(open) => {
            if (!open) setConfirm(null);
          }}
          title={t('inventory.detail.validateConfirm.title')}
          message={t('inventory.detail.validateConfirm.message', { count: progress.discrepancies })}
          confirmLabel={t('inventory.detail.validateConfirm.confirm')}
          pending={validate.isPending}
          error={validate.error ? getErrorMessage(validate.error) : null}
          onConfirm={() => {
            validate.mutate(undefined, {
              onSuccess: () => {
                notify.success(t('inventory.detail.validated'));
                setConfirm(null);
                window.scrollTo({ top: 0 });
              },
            });
          }}
        />
        <ConfirmDialog
          open={confirm === 'cancel'}
          onOpenChange={(open) => {
            if (!open) setConfirm(null);
          }}
          title={t('inventory.detail.cancelConfirm.title')}
          message={t('inventory.detail.cancelConfirm.message')}
          confirmLabel={t('inventory.detail.cancelConfirm.confirm')}
          tone="danger"
          requireReason
          pending={cancel.isPending}
          error={cancel.error ? getErrorMessage(cancel.error) : null}
          onConfirm={(reason) => {
            cancel.mutate(reason, {
              onSuccess: () => {
                notify.success(t('inventory.detail.cancelled'));
                setConfirm(null);
              },
            });
          }}
        />
      </>
    );
  }

  return (
    <>
      <BackLink to="/stock/inventaires" label={t('inventory.detail.back')} />
      {content}
    </>
  );
}
