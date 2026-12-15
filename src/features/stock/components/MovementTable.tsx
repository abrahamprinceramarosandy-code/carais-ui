import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatTime } from '@/shared/lib/format/date';
import { formatQuantityWithUnit } from '@/shared/lib/format/quantity';
import { DataTable, type DataTableColumn } from '@/shared/ui/DataTable';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import type { StockMovement } from '../api/types';
import { MOVEMENT_TYPE_BADGE } from '../lib/movement';

function SignedQuantity({ movement }: { movement: StockMovement }) {
  return (
    <span
      className={cn(
        'font-semibold whitespace-nowrap tabular-nums',
        movement.quantity < 0 ? 'text-danger-fg' : 'text-success-fg',
      )}
    >
      {formatQuantityWithUnit(movement.quantity, movement.product.unit, { signed: true })}
    </span>
  );
}

function MovementOrigin({ movement }: { movement: StockMovement }) {
  const { t } = useTranslation('stock');
  // Le motif de l'API cite souvent déjà le document (« Réception R-0005 (BC-0006) ») : pas de doublon
  const document =
    movement.document && !movement.reason?.includes(movement.document.number)
      ? t(`movements.documents.${movement.document.type}`, { number: movement.document.number })
      : null;
  if (!document && !movement.reason) return <span className="text-text-secondary">—</span>;
  return (
    <span className="flex flex-col gap-0.5">
      {movement.reason && <span>{movement.reason}</span>}
      {document && <span className="text-xs text-text-secondary">{document}</span>}
    </span>
  );
}

interface MovementTableProps {
  movements: readonly StockMovement[];
  isLoading: boolean;
  /** Liste globale : colonne produit + lien vers la fiche. Onglet d'une fiche : ni l'un ni l'autre. */
  showProduct: boolean;
}

export function MovementTable({ movements, isLoading, showProduct }: MovementTableProps) {
  const { t } = useTranslation('stock');

  const columns: DataTableColumn<StockMovement>[] = [
    ...(showProduct
      ? [
          {
            id: 'product',
            header: t('movements.columns.product'),
            cell: (movement: StockMovement) => (
              <span className="flex flex-col gap-0.5">
                <span>{movement.product.name}</span>
                <span className="text-xs font-normal text-text-secondary">{movement.product.reference}</span>
              </span>
            ),
          },
        ]
      : []),
    {
      id: 'date',
      header: t('movements.columns.date'),
      cell: (movement) => (
        <span className="flex flex-col gap-0.5 whitespace-nowrap tabular-nums">
          <span>{formatDate(movement.createdAt)}</span>
          <span className="text-xs text-text-secondary">{formatTime(movement.createdAt)}</span>
        </span>
      ),
    },
    {
      id: 'type',
      header: t('movements.columns.type'),
      cell: (movement) => <StatusBadge status={MOVEMENT_TYPE_BADGE[movement.type]} />,
    },
    {
      id: 'quantity',
      header: t('movements.columns.quantity'),
      align: 'right',
      cell: (movement) => <SignedQuantity movement={movement} />,
    },
    {
      id: 'balance',
      header: t('movements.columns.balance'),
      align: 'right',
      cell: (movement) => (
        <span className="whitespace-nowrap text-text-secondary">
          {formatQuantityWithUnit(movement.balanceAfter, movement.product.unit)}
        </span>
      ),
      visibleFrom: 'xl',
    },
    {
      id: 'origin',
      header: t('movements.columns.reason'),
      cell: (movement) => <MovementOrigin movement={movement} />,
    },
    {
      id: 'user',
      header: t('movements.columns.user'),
      cell: (movement) => movement.createdBy ?? <span className="text-text-secondary">—</span>,
      visibleFrom: 'xl',
    },
  ];

  return (
    <DataTable
      caption={t('movements.caption')}
      rows={movements}
      columns={columns}
      getRowId={(movement) => movement.id}
      getRowHref={showProduct ? (movement) => `/stock/produits/${movement.product.id}` : undefined}
      getRowLabel={showProduct ? (movement) => movement.product.name : undefined}
      isLoading={isLoading}
      skeletonRows={6}
      renderCard={(movement) => (
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            {showProduct && <span className="truncate font-semibold text-text">{movement.product.name}</span>}
            <span className="text-xs text-text-secondary tabular-nums">
              {formatDate(movement.createdAt)} · {formatTime(movement.createdAt)}
              {movement.createdBy ? ` · ${movement.createdBy}` : ''}
            </span>
            <span className="text-sm">
              <MovementOrigin movement={movement} />
            </span>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <SignedQuantity movement={movement} />
            <StatusBadge status={MOVEMENT_TYPE_BADGE[movement.type]} />
          </div>
        </div>
      )}
    />
  );
}
