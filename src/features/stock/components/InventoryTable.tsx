import { useTranslation } from 'react-i18next';
import { formatDate } from '@/shared/lib/format/date';
import { DataTable, type DataTableColumn } from '@/shared/ui/DataTable';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import type { InventoryListItem } from '../api/types';
import { INVENTORY_STATUS_BADGE } from '../lib/inventory';

function Progress({ inventory }: { inventory: InventoryListItem }) {
  const { t } = useTranslation('stock');
  const percent =
    inventory.lineCount > 0 ? Math.round((inventory.countedCount * 100) / inventory.lineCount) : 0;
  return (
    <div className="flex min-w-32 flex-col gap-1.5">
      <span className="text-sm text-text-secondary tabular-nums">
        {t('inventory.list.progress', { counted: inventory.countedCount, total: inventory.lineCount })}
      </span>
      <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-border-subtle">
        <div className="h-full rounded-full bg-ink" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

export function InventoryTable({
  inventories,
  isLoading,
}: {
  inventories: readonly InventoryListItem[];
  isLoading: boolean;
}) {
  const { t } = useTranslation('stock');
  const scope = (inventory: InventoryListItem) =>
    inventory.category
      ? t('inventory.scope.category', { name: inventory.category.name })
      : t('inventory.scope.all');

  const columns: DataTableColumn<InventoryListItem>[] = [
    {
      id: 'number',
      header: t('inventory.list.columns.number'),
      cell: (inventory) => <span className="tabular-nums">{inventory.number}</span>,
    },
    { id: 'scope', header: t('inventory.list.columns.scope'), cell: scope },
    {
      id: 'progress',
      header: t('inventory.list.columns.progress'),
      cell: (inventory) => <Progress inventory={inventory} />,
    },
    {
      id: 'status',
      header: t('inventory.list.columns.status'),
      cell: (inventory) => <StatusBadge status={INVENTORY_STATUS_BADGE[inventory.status]} />,
    },
    {
      id: 'createdAt',
      header: t('inventory.list.columns.createdAt'),
      cell: (inventory) => <span className="tabular-nums">{formatDate(inventory.createdAt)}</span>,
    },
    {
      id: 'validatedAt',
      header: t('inventory.list.columns.validatedAt'),
      visibleFrom: 'xl',
      cell: (inventory) =>
        inventory.validatedAt ? (
          <span className="tabular-nums">{formatDate(inventory.validatedAt)}</span>
        ) : (
          <span className="text-text-secondary">—</span>
        ),
    },
  ];

  return (
    <DataTable
      caption={t('inventory.list.caption')}
      rows={inventories}
      columns={columns}
      getRowId={(inventory) => inventory.id}
      getRowHref={(inventory) => `/stock/inventaires/${inventory.id}`}
      getRowLabel={(inventory) => t('inventory.list.open', { number: inventory.number })}
      isLoading={isLoading}
      skeletonRows={4}
      renderCard={(inventory) => (
        <div className="flex flex-col gap-2.5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="font-semibold text-text tabular-nums">{inventory.number}</span>
              <span className="text-xs text-text-secondary">
                {scope(inventory)} · {formatDate(inventory.createdAt)}
              </span>
            </div>
            <StatusBadge status={INVENTORY_STATUS_BADGE[inventory.status]} />
          </div>
          <Progress inventory={inventory} />
        </div>
      )}
    />
  );
}
