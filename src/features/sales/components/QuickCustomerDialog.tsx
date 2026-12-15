import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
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
import { Modal } from '@/shared/ui/Modal';
import { SelectField } from '@/shared/ui/SelectField';
import { TextField } from '@/shared/ui/TextField';
import { notify } from '@/shared/ui/toast';
import { useQuickCreateCustomer } from '../api/mutations';
import { customerOptionQuery } from '../api/queries';
import {
  createQuickCustomerSchema,
  EMPTY_QUICK_CUSTOMER,
  QUICK_CUSTOMER_FIELDS,
  type QuickCustomerValues,
  toQuickCustomerPayload,
} from '../schemas/quick-customer-schema';
import type { CustomerSummary } from './CustomerField';

interface PendingDuplicate {
  message: string;
  duplicates: DuplicateRecord[];
  values: QuickCustomerValues;
}

function QuickCustomerForm({
  onCreated,
  onCancel,
}: {
  onCreated: (customer: CustomerSummary) => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation('sales');
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const queryClient = useQueryClient();
  const create = useQuickCreateCustomer();
  const schema = useMemo(() => createQuickCustomerSchema(t), [t]);
  const [pending, setPending] = useState<PendingDuplicate | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [choosing, setChoosing] = useState<string | null>(null);
  const confirmLock = usePendingLock(create.isPending);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<QuickCustomerValues>({ resolver: zodResolver(schema), defaultValues: EMPTY_QUICK_CUSTOMER });

  const done = (customer: CustomerSummary, created: boolean) => {
    if (created) notify.success(t('quickCustomer.created', { name: customer.name }));
    onCreated(customer);
  };

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      done(await create.mutateAsync(toQuickCustomerPayload(values, false)), true);
    } catch (error) {
      // 409 : client semblable, l'utilisateur choisit l'existant ou crée quand même
      if (error instanceof ApiError && error.status === 409) {
        setPending({ message: error.message, duplicates: readDuplicates(error), values });
        return;
      }
      if (!applyFieldErrors(error, setError, QUICK_CUSTOMER_FIELDS)) setFormError(getErrorMessage(error));
    }
  });

  const confirmDuplicate = (values: QuickCustomerValues) => {
    if (confirmLock.busy) return;
    confirmLock.lock();
    create
      .mutateAsync(toQuickCustomerPayload(values, true))
      .then((customer) => {
        done(customer, true);
      })
      .catch((error: unknown) => {
        setPending(null);
        setFormError(getErrorMessage(error));
      });
  };

  const chooseExisting = (id: string) => {
    setChoosing(id);
    queryClient
      .query(customerOptionQuery(id))
      .then((customer) => {
        done(customer, false);
      })
      .catch((error: unknown) => {
        setChoosing(null);
        notify.error(getErrorMessage(error));
      });
  };

  if (pending) {
    return (
      <div className="flex flex-col gap-5">
        <Alert tone="warning">
          <p className="font-semibold">{t('quickCustomer.duplicates.title')}</p>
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
                aria-label={t('quickCustomer.duplicates.chooseNamed', { name: duplicate.name })}
                loading={choosing === duplicate.id}
                disabled={choosing !== null || confirmLock.busy}
                onClick={() => {
                  chooseExisting(duplicate.id);
                }}
              >
                {t('quickCustomer.duplicates.choose')}
              </Button>
            </li>
          ))}
        </ul>
        <div className="flex flex-col-reverse gap-2 md:flex-row md:justify-end">
          <Button
            variant="secondary"
            disabled={confirmLock.busy || choosing !== null}
            onClick={() => {
              setPending(null);
            }}
          >
            {t('quickCustomer.duplicates.edit')}
          </Button>
          <Button
            variant="secondary"
            loading={confirmLock.busy}
            disabled={!online || choosing !== null}
            onClick={() => {
              confirmDuplicate(pending.values);
            }}
          >
            {t('quickCustomer.duplicates.confirm')}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-5">
      {formError && <Alert tone="danger">{formError}</Alert>}
      <SelectField
        label={t('quickCustomer.type')}
        options={[
          { value: 'COMPANY', label: t('quickCustomer.types.COMPANY') },
          { value: 'INDIVIDUAL', label: t('quickCustomer.types.INDIVIDUAL') },
        ]}
        {...register('type')}
      />
      <TextField
        label={t('quickCustomer.name')}
        autoComplete="off"
        error={errors.name?.message}
        {...register('name')}
      />
      <TextField
        label={t('quickCustomer.phone')}
        type="tel"
        inputMode="tel"
        autoComplete="off"
        placeholder={t('quickCustomer.phonePlaceholder')}
        error={errors.phone?.message}
        {...register('phone')}
      />
      <TextField
        label={t('quickCustomer.city')}
        autoComplete="off"
        error={errors.city?.message}
        {...register('city')}
      />
      <p className="text-sm text-text-secondary">{t('quickCustomer.hint')}</p>
      <div className="flex flex-col-reverse gap-2 md:flex-row md:justify-end">
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          {t('quickCustomer.cancel')}
        </Button>
        <Button type="submit" loading={isSubmitting} disabled={!online}>
          {t('quickCustomer.submit')}
        </Button>
      </div>
    </form>
  );
}

/** Création d'un client sans quitter l'éditeur : l'essentiel seulement, le reste dans la fiche client. */
export function QuickCustomerDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (customer: CustomerSummary) => void;
}) {
  const { t } = useTranslation('sales');
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={t('quickCustomer.title')}
      description={t('quickCustomer.description')}
    >
      {open && (
        <QuickCustomerForm
          onCreated={(customer) => {
            onCreated(customer);
            onOpenChange(false);
          }}
          onCancel={() => {
            onOpenChange(false);
          }}
        />
      )}
    </Modal>
  );
}
