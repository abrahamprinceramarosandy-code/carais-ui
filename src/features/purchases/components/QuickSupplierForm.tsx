import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { type DuplicateRecord, readDuplicates } from '@/shared/api/duplicates';
import { ApiError } from '@/shared/api/errors';
import { applyFieldErrors } from '@/shared/api/form-errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { usePendingLock } from '@/shared/hooks/usePendingLock';
import { formatPhone } from '@/shared/lib/format/phone';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { TextField } from '@/shared/ui/TextField';
import { notify } from '@/shared/ui/toast';
import { useCreateSupplier } from '../api/mutations';
import type { SupplierChoice } from '../api/types';
import {
  createQuickSupplierSchema,
  EMPTY_QUICK_SUPPLIER,
  QUICK_SUPPLIER_FIELDS,
  type QuickSupplierValues,
  toQuickSupplierPayload,
} from '../schemas/quick-supplier-schema';

interface PendingDuplicate {
  message: string;
  duplicates: DuplicateRecord[];
  values: QuickSupplierValues;
}

interface QuickSupplierFormProps {
  onCreated: (supplier: SupplierChoice) => void;
  onCancel: () => void;
}

/** Fournisseur créé sans quitter le document ; 409 : choisir l'existant ou créer quand même. */
export function QuickSupplierForm({ onCreated, onCancel }: QuickSupplierFormProps) {
  const { t } = useTranslation('purchases');
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const create = useCreateSupplier();
  const schema = useMemo(() => createQuickSupplierSchema(t), [t]);
  const [pending, setPending] = useState<PendingDuplicate | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const confirmLock = usePendingLock(create.isPending);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<QuickSupplierValues>({ resolver: zodResolver(schema), defaultValues: EMPTY_QUICK_SUPPLIER });

  const created = (supplier: SupplierChoice) => {
    notify.success(t('quickSupplier.created', { name: supplier.name }));
    onCreated(supplier);
  };

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      created(await create.mutateAsync(toQuickSupplierPayload(values, false)));
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setPending({ message: error.message, duplicates: readDuplicates(error), values });
        return;
      }
      if (!applyFieldErrors(error, setError, QUICK_SUPPLIER_FIELDS)) setFormError(getErrorMessage(error));
    }
  });

  const confirmDuplicate = (values: QuickSupplierValues) => {
    if (confirmLock.busy) return;
    confirmLock.lock();
    create
      .mutateAsync(toQuickSupplierPayload(values, true))
      .then(created)
      .catch((error: unknown) => {
        setPending(null);
        setFormError(getErrorMessage(error));
      });
  };

  if (pending) {
    return (
      <div className="flex flex-col gap-5">
        <Alert tone="warning">
          <p className="font-semibold">{t('quickSupplier.duplicates.title')}</p>
          <p>{pending.message}</p>
        </Alert>
        <ul className="flex flex-col gap-2">
          {pending.duplicates.map((duplicate) => (
            <li
              key={duplicate.id}
              className="flex items-center justify-between gap-3 rounded-control border border-border px-3.5 py-2"
            >
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate text-sm font-semibold text-text">{duplicate.name}</span>
                {duplicate.phone && (
                  <span className="text-xs text-text-secondary tabular-nums">
                    {formatPhone(duplicate.phone)}
                  </span>
                )}
              </span>
              <Button
                variant="secondary"
                size="sm"
                aria-label={t('quickSupplier.duplicates.chooseNamed', { name: duplicate.name })}
                disabled={confirmLock.busy}
                onClick={() => {
                  onCreated({ id: duplicate.id, name: duplicate.name });
                }}
              >
                {t('quickSupplier.duplicates.choose')}
              </Button>
            </li>
          ))}
        </ul>
        <div className="flex flex-col-reverse gap-2 md:flex-row md:justify-end">
          <Button
            variant="secondary"
            disabled={confirmLock.busy}
            onClick={() => {
              setPending(null);
            }}
          >
            {t('quickSupplier.duplicates.edit')}
          </Button>
          <Button
            variant="secondary"
            loading={confirmLock.busy}
            disabled={!online}
            onClick={() => {
              confirmDuplicate(pending.values);
            }}
          >
            {t('quickSupplier.duplicates.confirm')}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-5">
      {formError && <Alert tone="danger">{formError}</Alert>}
      <TextField
        label={t('quickSupplier.name')}
        autoComplete="off"
        error={errors.name?.message}
        {...register('name')}
      />
      <TextField
        label={t('quickSupplier.phone')}
        type="tel"
        inputMode="tel"
        autoComplete="off"
        placeholder={t('quickSupplier.phonePlaceholder')}
        error={errors.phone?.message}
        {...register('phone')}
      />
      <TextField
        label={t('quickSupplier.city')}
        autoComplete="off"
        error={errors.city?.message}
        {...register('city')}
      />
      <div className="flex flex-col-reverse gap-2 md:flex-row md:justify-end">
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          {t('quickSupplier.cancel')}
        </Button>
        <Button type="submit" loading={isSubmitting} disabled={!online}>
          {t('quickSupplier.submit')}
        </Button>
      </div>
    </form>
  );
}

/** Lien « Créer un fournisseur » sous une liste ou un champ de fournisseur. */
export function QuickSupplierLink({ onClick }: { onClick: () => void }) {
  const { t } = useTranslation('purchases');
  return (
    <p className="flex flex-wrap items-center gap-x-1 text-sm text-text-secondary">
      {t('quickSupplier.createHint')}
      <button
        type="button"
        className="inline-flex min-h-11 items-center rounded-item font-semibold text-brand underline-offset-4 transition-colors hover:text-brand-dark hover:underline"
        onClick={onClick}
      >
        {t('quickSupplier.createLink')}
      </button>
    </p>
  );
}
