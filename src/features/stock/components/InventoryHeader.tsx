import { Ban } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { formatDate, formatTime } from '@/shared/lib/format/date';
import { Button } from '@/shared/ui/Button';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { NoBreakNumbers } from '@/shared/ui/NoBreakNumbers';
import type { Inventory } from '../api/types';
import { INVENTORY_STATUS_BADGE } from '../lib/inventory';

interface InventoryHeaderProps {
  inventory: Inventory;
  canCancel: boolean;
  onCancel: () => void;
}

/** Numéro, état, périmètre, dates et bouton d'annulation (administrateur, inventaire en cours). */
export function InventoryHeader({ inventory, canCancel, onCancel }: InventoryHeaderProps) {
  const { t } = useTranslation('stock');
  const online = useOnlineStatus();
  const scope = inventory.category
    ? t('inventory.scope.category', { name: inventory.category.name })
    : t('inventory.scope.all');
  const started = t('inventory.detail.startedAt', {
    date: formatDate(inventory.createdAt),
    time: formatTime(inventory.createdAt),
  });
  const validated = inventory.validatedAt
    ? t('inventory.detail.validatedAt', {
        date: formatDate(inventory.validatedAt),
        time: formatTime(inventory.validatedAt),
      })
    : null;

  return (
    <header className="mb-5 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
      <div className="flex min-w-0 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight text-text md:text-title">
            <NoBreakNumbers text={t('inventory.detail.title', { number: inventory.number })} />
          </h1>
          <StatusBadge status={INVENTORY_STATUS_BADGE[inventory.status]} />
        </div>
        <p className="text-sm text-text-secondary">
          {[scope, started, validated].filter(Boolean).join(' · ')}
        </p>
        {inventory.notes && <p className="text-sm text-text-secondary">{inventory.notes}</p>}
      </div>
      {canCancel && (
        <Button variant="ghost" onClick={onCancel} disabled={!online}>
          <Ban aria-hidden className="size-4.5" strokeWidth={1.8} />
          {t('inventory.detail.cancel')}
        </Button>
      )}
    </header>
  );
}
