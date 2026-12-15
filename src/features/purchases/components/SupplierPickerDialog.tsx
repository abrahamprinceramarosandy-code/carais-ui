import { Check, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';
import { SearchInput } from '@/shared/ui/SearchInput';
import { Skeleton } from '@/shared/ui/Skeleton';
import { useSuppliers } from '../api/queries';
import type { SupplierChoice } from '../api/types';
import { QuickSupplierForm, QuickSupplierLink } from './QuickSupplierForm';

function SupplierSearch({
  selectedIds,
  onPick,
  onCreate,
}: {
  selectedIds: ReadonlySet<string>;
  onPick: (supplier: SupplierChoice) => void;
  onCreate: () => void;
}) {
  const { t } = useTranslation('purchases');
  const { t: tc } = useTranslation();
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search.trim());
  const suppliers = useSuppliers({
    isActive: true,
    page: 1,
    pageSize: 20,
    sort: 'name',
    order: 'asc',
    ...(q ? { q } : {}),
  });
  const items = suppliers.data?.items ?? [];

  let results;
  if (suppliers.isPending) {
    results = (
      <div aria-busy className="flex flex-col gap-2">
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} className="h-14 w-full rounded-control" />
        ))}
      </div>
    );
  } else if (suppliers.isError && !suppliers.data) {
    results = (
      <div className="flex flex-col items-start gap-3 py-2">
        <p className="text-sm text-danger-fg">{t('priceRequests.form.suppliersError')}</p>
        <Button variant="secondary" size="sm" onClick={() => void suppliers.refetch()}>
          {tc('actions.retry')}
        </Button>
      </div>
    );
  } else if (items.length === 0) {
    results = (
      <p className="py-4 text-center text-sm text-text-secondary">{t('priceRequests.form.noSuppliers')}</p>
    );
  } else {
    results = (
      <ul className="flex flex-col gap-1.5">
        {items.map((supplier) => {
          const already = selectedIds.has(supplier.id);
          return (
            <li key={supplier.id}>
              <button
                type="button"
                disabled={already}
                aria-label={t('priceRequests.form.supplierPick', { name: supplier.name })}
                onClick={() => {
                  onPick(supplier);
                }}
                className="flex min-h-14 w-full items-center justify-between gap-3 rounded-control border border-border px-3.5 py-2 text-left transition-colors hover:border-border-strong hover:bg-surface-alt disabled:cursor-default disabled:bg-surface-alt disabled:hover:border-border"
              >
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate text-sm font-semibold text-text">{supplier.name}</span>
                  <span className="text-xs text-text-secondary">
                    {[supplier.city, t('suppliers.list.productCount', { count: supplier.productCount })]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </span>
                {already ? (
                  <Check aria-hidden className="size-4 shrink-0 text-text-secondary" strokeWidth={2} />
                ) : (
                  <ChevronRight aria-hidden className="size-4 shrink-0 text-text-secondary" strokeWidth={2} />
                )}
              </button>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <SearchInput
        label={t('priceRequests.form.supplierSearch')}
        placeholder={t('suppliers.list.searchPlaceholder')}
        value={search}
        onChange={setSearch}
      />
      <div className="max-h-80 overflow-y-auto">{results}</div>
      <QuickSupplierLink onClick={onCreate} />
    </div>
  );
}

interface SupplierPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedIds: ReadonlySet<string>;
  onPick: (supplier: SupplierChoice) => void;
}

/**
 * Choix d'un fournisseur actif (recherche serveur, 300 ms). Un fournisseur absent se crée dans la même fenêtre ;
 * un doublon signalé par l'API peut être choisi à la place.
 */
export function SupplierPickerDialog({ open, onOpenChange, selectedIds, onPick }: SupplierPickerDialogProps) {
  const { t } = useTranslation('purchases');
  const [creating, setCreating] = useState(false);
  const close = (next: boolean) => {
    if (!next) setCreating(false);
    onOpenChange(next);
  };
  const pick = (supplier: SupplierChoice) => {
    // Un doublon choisi peut déjà figurer sur la demande : pas de deuxième ligne
    if (!selectedIds.has(supplier.id)) onPick(supplier);
    close(false);
  };

  return (
    <Modal
      open={open}
      onOpenChange={close}
      title={creating ? t('quickSupplier.title') : t('priceRequests.form.addSupplier')}
      description={creating ? t('quickSupplier.description') : undefined}
    >
      {open &&
        (creating ? (
          <QuickSupplierForm
            onCreated={pick}
            onCancel={() => {
              setCreating(false);
            }}
          />
        ) : (
          <SupplierSearch
            selectedIds={selectedIds}
            onPick={pick}
            onCreate={() => {
              setCreating(true);
            }}
          />
        ))}
    </Modal>
  );
}
