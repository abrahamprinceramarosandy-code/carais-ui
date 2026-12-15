import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { type DuplicateRecord, readDuplicates } from '@/shared/api/duplicates';
import { ApiError } from '@/shared/api/errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { BackLink } from '@/shared/ui/BackLink';
import { DuplicateWarning } from '@/shared/ui/DuplicateWarning';
import { PageHeader } from '@/shared/ui/PageHeader';
import { PageTitle } from '@/shared/ui/PageTitle';
import { notify } from '@/shared/ui/toast';
import { useCreateSupplier } from '../api/mutations';
import { SupplierForm } from '../components/SupplierForm';
import { EMPTY_SUPPLIER, type SupplierFormValues, toSupplierPayload } from '../schemas/supplier-schema';

interface PendingDuplicate {
  message: string;
  duplicates: DuplicateRecord[];
  values: SupplierFormValues;
}

export default function SupplierCreatePage() {
  const { t } = useTranslation('purchases');
  const navigate = useNavigate();
  const create = useCreateSupplier();
  const getErrorMessage = useErrorMessage();
  const [pending, setPending] = useState<PendingDuplicate | null>(null);

  const save = async (values: SupplierFormValues, confirmDuplicate: boolean) => {
    const supplier = await create.mutateAsync({ ...toSupplierPayload(values), confirmDuplicate });
    notify.success(t('suppliers.form.created'));
    void navigate(`/achats/fournisseurs/${supplier.id}`, { replace: true });
  };

  const onSubmit = async (values: SupplierFormValues) => {
    try {
      await save(values, false);
    } catch (error) {
      // 409 : fournisseur semblable, l'utilisateur décide de créer quand même ou non
      if (error instanceof ApiError && error.status === 409) {
        setPending({ message: error.message, duplicates: readDuplicates(error), values });
        return;
      }
      throw error;
    }
  };

  return (
    <>
      <PageTitle title={t('suppliers.form.createTitle')} />
      <BackLink to="/achats/fournisseurs" label={t('suppliers.detail.back')} />
      <PageHeader title={t('suppliers.form.createTitle')} />
      <div className="max-w-4xl">
        <SupplierForm
          mode="create"
          defaultValues={EMPTY_SUPPLIER}
          onSubmit={onSubmit}
          cancelHref="/achats/fournisseurs"
          submitting={create.isPending && pending === null}
          notice={
            pending && (
              <DuplicateWarning
                message={pending.message}
                duplicates={pending.duplicates}
                pending={create.isPending}
                hrefFor={(id) => `/achats/fournisseurs/${id}`}
                labels={{
                  title: t('suppliers.form.duplicates.title'),
                  open: t('suppliers.form.duplicates.open'),
                  cancel: t('suppliers.form.duplicates.cancel'),
                  confirm: t('suppliers.form.duplicates.confirm'),
                }}
                onCancel={() => {
                  setPending(null);
                }}
                onConfirm={() => {
                  save(pending.values, true).catch((error: unknown) => {
                    setPending(null);
                    notify.error(getErrorMessage(error));
                  });
                }}
              />
            )
          }
        />
      </div>
    </>
  );
}
