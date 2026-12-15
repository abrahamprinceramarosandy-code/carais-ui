import { Package, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { emptyToNull } from '@/shared/lib/validation';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Modal } from '@/shared/ui/Modal';
import { TextField } from '@/shared/ui/TextField';
import { notify } from '@/shared/ui/toast';
import { useRemoveSupplierProduct, useSetSupplierProduct } from '../api/mutations';
import type { SupplierProduct } from '../api/types';
import { ProductPickerDialog } from './ProductPickerDialog';

interface ReferenceDialogProps {
  item: { productId: string; name: string; reference: string } | null;
  onClose: () => void;
  onSave: (productId: string, reference: string | null) => Promise<unknown>;
}

/** Référence du produit dans le catalogue du fournisseur (facultative). */
function ReferenceDialog({ item, onClose, onSave }: ReferenceDialogProps) {
  const { t } = useTranslation('purchases');
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const [reference, setReference] = useState(item?.reference ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  return (
    <Modal
      open={item !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={item?.name ?? ''}
      busy={saving}
    >
      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (!item || saving) return;
          setSaving(true);
          setError(null);
          onSave(item.productId, emptyToNull(reference.trim()))
            .then(() => {
              notify.success(t('suppliers.products.saved'));
              onClose();
            })
            .catch((saveError: unknown) => {
              setError(getErrorMessage(saveError));
            })
            .finally(() => {
              setSaving(false);
            });
        }}
      >
        {error && <Alert tone="danger">{error}</Alert>}
        <TextField
          label={t('suppliers.products.reference')}
          hint={t('suppliers.products.referenceHint')}
          autoComplete="off"
          value={reference}
          onChange={(event) => {
            setReference(event.target.value);
          }}
        />
        <div className="flex flex-col-reverse gap-2 md:flex-row md:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            {t('suppliers.products.cancel')}
          </Button>
          <Button type="submit" loading={saving} disabled={!online}>
            {t('suppliers.products.save')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

interface SupplierProductsTabProps {
  supplierId: string;
  products: readonly SupplierProduct[];
  canEdit: boolean;
}

/** Produits fournis : proposent ce fournisseur dans les demandes de prix. Aucun prix sur ce lien. */
export function SupplierProductsTab({ supplierId, products, canEdit }: SupplierProductsTabProps) {
  const { t } = useTranslation('purchases');
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const setProduct = useSetSupplierProduct(supplierId);
  const remove = useRemoveSupplierProduct(supplierId);
  const [picking, setPicking] = useState(false);
  const [editing, setEditing] = useState<{ productId: string; name: string; reference: string } | null>(null);
  const [removing, setRemoving] = useState<SupplierProduct | null>(null);

  const save = (productId: string, supplierReference: string | null) =>
    setProduct.mutateAsync({ productId, supplierReference });

  const addButton = canEdit ? (
    <Button
      variant="secondary"
      size="sm"
      disabled={!online}
      onClick={() => {
        setPicking(true);
      }}
    >
      <Plus aria-hidden className="size-4" strokeWidth={2} />
      {t('suppliers.products.add')}
    </Button>
  ) : undefined;

  return (
    <div>
      {products.length === 0 ? (
        <EmptyState
          icon={Package}
          title={t('suppliers.products.empty.title')}
          description={t('suppliers.products.empty.description')}
          action={addButton}
        />
      ) : (
        <>
          {addButton && <div className="flex justify-end px-4 pt-4 md:px-6">{addButton}</div>}
          <ul className="divide-y divide-border-subtle">
            {products.map(({ product, supplierReference }) => (
              <li key={product.id} className="flex items-center justify-between gap-4 px-4 py-3 md:px-6">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="font-semibold text-text">{product.name}</span>
                  {supplierReference && (
                    <span className="text-sm text-text-secondary">
                      {t('suppliers.products.referenceOf', { reference: supplierReference })}
                    </span>
                  )}
                </div>
                {canEdit && (
                  <div className="flex shrink-0 gap-1">
                    <Button
                      variant="ghost"
                      size="iconSm"
                      aria-label={t('suppliers.products.editReference', { name: product.name })}
                      disabled={!online}
                      onClick={() => {
                        setEditing({
                          productId: product.id,
                          name: product.name,
                          reference: supplierReference ?? '',
                        });
                      }}
                    >
                      <Pencil aria-hidden className="size-4.5" strokeWidth={1.8} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="iconSm"
                      className="hover:text-danger-fg"
                      aria-label={t('suppliers.products.remove', { name: product.name })}
                      disabled={!online}
                      onClick={() => {
                        remove.reset();
                        setRemoving({ product, supplierReference });
                      }}
                    >
                      <Trash2 aria-hidden className="size-4.5" strokeWidth={1.8} />
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}

      <ProductPickerDialog
        open={picking}
        onOpenChange={setPicking}
        selectedIds={new Set(products.map(({ product }) => product.id))}
        onPick={(product) => {
          // Ajouté sans référence ; la fenêtre suivante propose de la saisir
          save(product.id, null)
            .then(() => {
              setEditing({ productId: product.id, name: product.name, reference: '' });
            })
            .catch((error: unknown) => {
              notify.error(getErrorMessage(error));
            });
        }}
      />
      <ReferenceDialog
        key={editing?.productId ?? 'none'}
        item={editing}
        onClose={() => {
          setEditing(null);
        }}
        onSave={save}
      />
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => {
          if (!open) setRemoving(null);
        }}
        title={t('suppliers.products.removeConfirm.title', { name: removing?.product.name ?? '' })}
        message={t('suppliers.products.removeConfirm.message')}
        confirmLabel={t('suppliers.products.removeConfirm.confirm')}
        tone="danger"
        pending={remove.isPending}
        error={remove.error ? getErrorMessage(remove.error) : null}
        onConfirm={() => {
          if (!removing) return;
          remove.mutate(removing.product.id, {
            onSuccess: () => {
              notify.success(t('suppliers.products.removed'));
              setRemoving(null);
            },
          });
        }}
      />
    </div>
  );
}
