import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { usePendingLock } from '@/shared/hooks/usePendingLock';
import { useProductCategories } from '@/shared/reference/queries';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';
import { SelectField } from '@/shared/ui/SelectField';
import { TextareaField } from '@/shared/ui/TextareaField';
import { notify } from '@/shared/ui/toast';
import { useCreateInventory } from '../api/mutations';

function CreateInventoryForm({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation('stock');
  const navigate = useNavigate();
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const categories = useProductCategories();
  const create = useCreateInventory();
  const submitLock = usePendingLock(create.isPending);
  const [categoryId, setCategoryId] = useState('');
  const [notes, setNotes] = useState('');

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (submitLock.busy) return;
        submitLock.lock();
        create.mutate(
          { categoryId: categoryId || null, notes: notes.trim() || null },
          {
            onSuccess: (inventory) => {
              notify.success(t('inventory.create.created'));
              onDone();
              void navigate(`/stock/inventaires/${inventory.id}`);
            },
          },
        );
      }}
    >
      {/* 422 « déjà en cours pour ce périmètre » : message de l'API (avec le numéro de l'inventaire) */}
      {create.error && <Alert tone="danger">{getErrorMessage(create.error)}</Alert>}
      <SelectField
        label={t('inventory.create.scope')}
        placeholder={t('inventory.create.allProducts')}
        options={(categories.data ?? []).map((category) => ({ value: category.id, label: category.name }))}
        value={categoryId}
        onChange={(event) => {
          setCategoryId(event.target.value);
        }}
      />
      <TextareaField
        label={t('inventory.create.notes')}
        placeholder={t('inventory.create.notesPlaceholder')}
        rows={2}
        value={notes}
        onChange={(event) => {
          setNotes(event.target.value);
        }}
      />
      <div className="flex flex-col-reverse gap-2 md:flex-row md:justify-end">
        <Button variant="secondary" onClick={onDone} disabled={create.isPending}>
          {t('form.cancel')}
        </Button>
        <Button type="submit" loading={submitLock.busy} disabled={!online}>
          {t('inventory.create.submit')}
        </Button>
      </div>
    </form>
  );
}

export function CreateInventoryDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation('stock');
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={t('inventory.create.title')}
      description={t('inventory.create.description')}
    >
      {open && (
        <CreateInventoryForm
          onDone={() => {
            onOpenChange(false);
          }}
        />
      )}
    </Modal>
  );
}
