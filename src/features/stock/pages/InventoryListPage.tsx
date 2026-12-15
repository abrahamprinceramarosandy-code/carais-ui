import { ClipboardList, Plus, SearchX } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { cn } from '@/shared/lib/cn';
import { LIST_PAGE_SIZE } from '@/shared/lib/url-list';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { FilterChip } from '@/shared/ui/FilterChip';
import { PageHeader } from '@/shared/ui/PageHeader';
import { PageTitle } from '@/shared/ui/PageTitle';
import { Pagination } from '@/shared/ui/Pagination';
import { useInventories } from '../api/queries';
import { CreateInventoryDialog } from '../components/CreateInventoryDialog';
import { InventoryTable } from '../components/InventoryTable';
import { StockSubNav } from '../components/StockSubNav';
import {
  type InventoryStatusFilter,
  parseInventoryParams,
  serializeInventoryParams,
  toInventoryQuery,
} from '../hooks/list-params';
import { useStockAccess } from '../hooks/useStockAccess';
import { useUrlListState } from '@/shared/hooks/useUrlListState';

const codec = { parse: parseInventoryParams, serialize: serializeInventoryParams };

export default function InventoryListPage() {
  const { t } = useTranslation('stock');
  const online = useOnlineStatus();
  const access = useStockAccess();
  const getErrorMessage = useErrorMessage();
  const { state, update } = useUrlListState(codec);
  const inventories = useInventories(toInventoryQuery(state));
  const [creating, setCreating] = useState(false);

  const chips: { value: InventoryStatusFilter; label: string }[] = [
    { value: '', label: t('inventory.list.filters.all') },
    { value: 'IN_PROGRESS', label: t('inventory.list.filters.inProgress') },
    { value: 'VALIDATED', label: t('inventory.list.filters.validated') },
    { value: 'CANCELLED', label: t('inventory.list.filters.cancelled') },
  ];
  const items = inventories.data?.items ?? [];
  const startButton = access.canEdit ? (
    <Button
      disabled={!online}
      onClick={() => {
        setCreating(true);
      }}
    >
      <Plus aria-hidden className="size-4.5" strokeWidth={2} />
      {t('inventory.list.new')}
    </Button>
  ) : null;

  let body;
  if (inventories.isError && !inventories.data) {
    body = (
      <ErrorState
        title={t('inventory.list.error')}
        message={getErrorMessage(inventories.error)}
        onRetry={() => void inventories.refetch()}
        retrying={inventories.isRefetching}
      />
    );
  } else if (!inventories.isPending && items.length === 0) {
    body = state.status ? (
      <EmptyState
        icon={SearchX}
        title={t('inventory.list.noResults.title')}
        description={t('inventory.list.noResults.description')}
        action={
          <Button
            variant="secondary"
            onClick={() => {
              update({ status: '' });
            }}
          >
            {t('inventory.list.filters.clear')}
          </Button>
        }
      />
    ) : (
      <EmptyState
        icon={ClipboardList}
        title={t('inventory.list.empty.title')}
        description={t('inventory.list.empty.description')}
        action={
          access.canEdit ? (
            <Button
              variant="secondary"
              disabled={!online}
              onClick={() => {
                setCreating(true);
              }}
            >
              {t('inventory.list.empty.action')}
            </Button>
          ) : undefined
        }
      />
    );
  } else {
    body = (
      <div className={cn('transition-opacity', inventories.isPlaceholderData && 'opacity-60')}>
        <InventoryTable inventories={items} isLoading={inventories.isPending} />
        {inventories.data && (
          <Pagination
            page={inventories.data.page}
            pageSize={inventories.data.pageSize || LIST_PAGE_SIZE}
            total={inventories.data.total}
            onPageChange={(page) => {
              update({ page });
            }}
          />
        )}
      </div>
    );
  }

  return (
    <>
      <PageTitle title={t('inventory.list.title')} />
      <PageHeader
        title={t('list.title')}
        description={t('inventory.list.description')}
        actions={startButton}
      />
      <StockSubNav />
      <Card className="overflow-hidden">
        <div
          role="group"
          aria-label={t('inventory.list.filters.label')}
          className="flex flex-wrap gap-2 border-b border-border-subtle p-4 md:p-5"
        >
          {chips.map((chip) => (
            <FilterChip
              key={chip.value || 'all'}
              active={state.status === chip.value}
              onClick={() => {
                update({ status: chip.value });
              }}
            >
              {chip.label}
            </FilterChip>
          ))}
        </div>
        {body}
      </Card>
      <CreateInventoryDialog open={creating} onOpenChange={setCreating} />
    </>
  );
}
