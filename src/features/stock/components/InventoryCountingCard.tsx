import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '@/shared/ui/Card';
import { FilterChip } from '@/shared/ui/FilterChip';
import { SearchInput } from '@/shared/ui/SearchInput';
import type { InventoryLine } from '../api/types';
import { filterLines, inventoryProgress, type LineFilter } from '../lib/inventory';
import { InventoryCountRow } from './InventoryCountRow';

interface InventoryCountingCardProps {
  lines: readonly InventoryLine[];
  readOnly: boolean;
  editable: boolean;
  savingIds: ReadonlySet<string>;
  errors: Readonly<Record<string, string>>;
  onCommit: (line: InventoryLine, value: number | null) => void;
}

/** Saisie du comptage : filtre (toutes, à compter, écarts), recherche au-delà de 8 lignes, une ligne par produit. */
export function InventoryCountingCard({
  lines,
  readOnly,
  editable,
  savingIds,
  errors,
  onCommit,
}: InventoryCountingCardProps) {
  const { t } = useTranslation('stock');
  const [filter, setFilter] = useState<LineFilter>('all');
  const [search, setSearch] = useState('');
  const progress = inventoryProgress(lines);
  const visibleLines = filterLines(lines, filter, search);
  const chips: { value: LineFilter; label: string }[] = [
    { value: 'all', label: t('inventory.detail.filters.all') },
    {
      value: 'toCount',
      label: t('inventory.detail.filters.toCount', { count: progress.remaining }),
    },
    {
      value: 'discrepancies',
      label: t('inventory.detail.filters.discrepancies', { count: progress.discrepancies }),
    },
  ];

  return (
    <Card className="overflow-hidden xl:col-span-2">
      <div className="flex flex-col gap-3 border-b border-border-subtle p-4 md:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-text">{t('inventory.detail.counting')}</h2>
          <div role="group" aria-label={t('inventory.detail.filters.label')} className="flex flex-wrap gap-2">
            {chips.map((chip) => (
              <FilterChip
                key={chip.value}
                active={filter === chip.value}
                onClick={() => {
                  setFilter(chip.value);
                }}
              >
                {chip.label}
              </FilterChip>
            ))}
          </div>
        </div>
        {lines.length > 8 && (
          <SearchInput
            label={t('inventory.detail.searchLabel')}
            placeholder={t('inventory.detail.searchPlaceholder')}
            value={search}
            onChange={setSearch}
          />
        )}
      </div>
      <div className="hidden grid-cols-12 gap-x-3 border-b border-border-subtle px-5 py-2.5 text-xs font-semibold text-text-secondary md:grid">
        <span className="col-span-5">{t('inventory.detail.columns.product')}</span>
        <span className="col-span-2 text-right">{t('inventory.detail.columns.theoretical')}</span>
        <span className="col-span-3 pl-3">{t('inventory.detail.columns.counted')}</span>
        <span className="col-span-2">{t('inventory.detail.columns.difference')}</span>
      </div>
      {visibleLines.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-text-secondary">{t('inventory.detail.noLines')}</p>
      ) : (
        <ul className="divide-y divide-border-subtle">
          {visibleLines.map((line) => (
            <InventoryCountRow
              key={line.id}
              line={line}
              readOnly={readOnly}
              editable={editable}
              saving={savingIds.has(line.id)}
              error={errors[line.id]}
              onCommit={onCommit}
            />
          ))}
        </ul>
      )}
    </Card>
  );
}
