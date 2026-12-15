import { type LucideIcon, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { useProductCategories, useUnits } from '@/shared/reference/queries';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { Skeleton } from '@/shared/ui/Skeleton';
import { notify } from '@/shared/ui/toast';
import { useDeleteReferenceItem } from '../api/mutations';
import type { ReferenceItem, ReferenceKind } from '../api/types';
import { ReferenceItemDialog } from './ReferenceItemDialog';

function useReferenceItems(kind: ReferenceKind) {
  const categories = useProductCategories();
  const units = useUnits();
  return kind === 'categories' ? categories : units;
}

/** Catégories de produits ou unités : liste, ajout, renommage, suppression si aucun produit ne l'utilise. */
export function ReferenceListCard({ kind, icon }: { kind: ReferenceKind; icon: LucideIcon }) {
  const { t } = useTranslation('settings');
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const items = useReferenceItems(kind);
  const remove = useDeleteReferenceItem(kind);
  const [dialog, setDialog] = useState<{ open: boolean; item: ReferenceItem | null }>({
    open: false,
    item: null,
  });
  const [deleting, setDeleting] = useState<ReferenceItem | null>(null);

  const addButton = (
    <Button
      variant="secondary"
      disabled={!online}
      onClick={() => {
        setDialog({ open: true, item: null });
      }}
    >
      <Plus aria-hidden className="size-4" strokeWidth={2} />
      {t(`catalog.${kind}.add`)}
    </Button>
  );

  let body;
  if (items.isPending) {
    body = (
      <div aria-busy className="flex flex-col gap-3 p-4 md:p-6">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-10 w-full" />
        ))}
      </div>
    );
  } else if (items.isError) {
    body = (
      <ErrorState
        title={t(`catalog.${kind}.error`)}
        message={getErrorMessage(items.error)}
        onRetry={() => void items.refetch()}
        retrying={items.isRefetching}
      />
    );
  } else if (items.data.length === 0) {
    body = (
      <EmptyState
        icon={icon}
        title={t(`catalog.${kind}.empty.title`)}
        description={t(`catalog.${kind}.empty.description`)}
      />
    );
  } else {
    body = (
      <ul
        aria-label={t(`catalog.${kind}.title`)}
        className="divide-y divide-border-subtle border-t border-border-subtle"
      >
        {[...items.data]
          .sort((a, b) => a.name.localeCompare(b.name, 'fr'))
          .map((item) => {
            const inUse = item.productCount > 0;
            return (
              <li key={item.id} className="flex items-center justify-between gap-3 px-4 py-2 md:px-6">
                <div className="flex min-w-0 flex-col">
                  <span className="truncate font-medium text-text">{item.name}</span>
                  <span className="text-sm text-text-secondary">
                    {t('catalog.productCount', { count: item.productCount })}
                    {'allowDecimals' in item && (
                      <> · {item.allowDecimals ? t('catalog.units.decimals') : t('catalog.units.integers')}</>
                    )}
                  </span>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button
                    variant="ghost"
                    size="iconSm"
                    aria-label={t('catalog.editLabel', { name: item.name })}
                    disabled={!online}
                    onClick={() => {
                      setDialog({ open: true, item });
                    }}
                  >
                    <Pencil aria-hidden className="size-4.5" strokeWidth={1.8} />
                  </Button>
                  <Button
                    variant="ghost"
                    size="iconSm"
                    className="hover:text-danger-fg"
                    aria-label={t('catalog.deleteLabel', { name: item.name })}
                    // L'API refuse aussi (422) : le bouton l'indique avant
                    title={inUse ? t('catalog.inUse', { count: item.productCount }) : undefined}
                    disabled={!online || inUse}
                    onClick={() => {
                      remove.reset();
                      setDeleting(item);
                    }}
                  >
                    <Trash2 aria-hidden className="size-4.5" strokeWidth={1.8} />
                  </Button>
                </div>
              </li>
            );
          })}
      </ul>
    );
  }

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-3 p-4 md:flex-row md:items-start md:justify-between md:px-6 md:pt-6">
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-semibold text-text">{t(`catalog.${kind}.title`)}</h2>
          <p className="text-sm text-text-secondary">{t(`catalog.${kind}.description`)}</p>
        </div>
        {addButton}
      </div>
      {body}

      <ReferenceItemDialog
        kind={kind}
        open={dialog.open}
        item={dialog.item}
        onOpenChange={(open) => {
          setDialog((current) => ({ ...current, open }));
        }}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title={t(`catalog.${kind}.deleteConfirm.title`, { name: deleting?.name ?? '' })}
        message={t(`catalog.${kind}.deleteConfirm.message`)}
        confirmLabel={t(`catalog.${kind}.deleteConfirm.confirm`)}
        tone="danger"
        pending={remove.isPending}
        error={remove.error ? getErrorMessage(remove.error) : null}
        onConfirm={() => {
          if (!deleting) return;
          remove.mutate(deleting.id, {
            onSuccess: () => {
              notify.success(t('catalog.deleted', { name: deleting.name }));
              setDeleting(null);
            },
          });
        }}
      />
    </Card>
  );
}
