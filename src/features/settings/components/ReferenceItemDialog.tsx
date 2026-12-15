import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { applyFieldErrors } from '@/shared/api/form-errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';
import { Switch } from '@/shared/ui/Switch';
import { TextField } from '@/shared/ui/TextField';
import { notify } from '@/shared/ui/toast';
import { useSaveReferenceItem } from '../api/mutations';
import type { ReferenceItem, ReferenceKind } from '../api/types';
import { createReferenceItemSchema, type ReferenceItemFormValues } from '../schemas/reference-item-schema';

interface ReferenceItemFormProps {
  kind: ReferenceKind;
  item: ReferenceItem | null;
  onDone: () => void;
}

function ReferenceItemForm({ kind, item, onDone }: ReferenceItemFormProps) {
  const { t } = useTranslation('settings');
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const save = useSaveReferenceItem(kind);
  const [formError, setFormError] = useState<string | null>(null);
  const schema = useMemo(() => createReferenceItemSchema(t), [t]);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ReferenceItemFormValues>({
    resolver: zodResolver(schema),
    // Nouvelle unité : entière par défaut, comme l'API (pièce, sac, carton)
    defaultValues: {
      name: item?.name ?? '',
      allowDecimals: item && 'allowDecimals' in item ? item.allowDecimals : false,
    },
  });

  const submit = handleSubmit(async ({ name, allowDecimals }) => {
    setFormError(null);
    try {
      const saved = await save.mutateAsync({ id: item?.id, name, allowDecimals });
      notify.success(t('catalog.saved', { name: saved.name }));
      onDone();
    } catch (error) {
      // « Cette unité existe déjà. » : reporté sur le champ, pas en double au-dessus
      setFormError(applyFieldErrors(error, setError, ['name']) ? null : getErrorMessage(error));
    }
  });

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-5">
      {formError && <Alert tone="danger">{formError}</Alert>}
      <TextField
        label={t(`catalog.${kind}.name`)}
        placeholder={t(`catalog.${kind}.namePlaceholder`)}
        autoComplete="off"
        error={errors.name?.message}
        {...register('name')}
      />
      {kind === 'units' && (
        <Switch
          label={t('catalog.units.allowDecimals')}
          hint={t('catalog.units.allowDecimalsHint')}
          {...register('allowDecimals')}
        />
      )}
      <div className="flex flex-col-reverse gap-2 md:flex-row md:justify-end">
        <Button variant="secondary" onClick={onDone} disabled={isSubmitting}>
          {t('catalog.cancel')}
        </Button>
        <Button type="submit" loading={isSubmitting} disabled={!online}>
          {t('catalog.submit')}
        </Button>
      </div>
    </form>
  );
}

interface ReferenceItemDialogProps {
  kind: ReferenceKind;
  open: boolean;
  /** null = création. */
  item: ReferenceItem | null;
  onOpenChange: (open: boolean) => void;
}

export function ReferenceItemDialog({ kind, open, item, onOpenChange }: ReferenceItemDialogProps) {
  const { t } = useTranslation('settings');
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={item ? t(`catalog.${kind}.editTitle`) : t(`catalog.${kind}.addTitle`)}
    >
      {open && (
        <ReferenceItemForm
          key={item?.id ?? 'new'}
          kind={kind}
          item={item}
          onDone={() => {
            onOpenChange(false);
          }}
        />
      )}
    </Modal>
  );
}
