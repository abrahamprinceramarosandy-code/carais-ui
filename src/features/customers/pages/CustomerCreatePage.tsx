import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { readDuplicates } from '@/shared/api/duplicates';
import { ApiError } from '@/shared/api/errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { PageHeader } from '@/shared/ui/PageHeader';
import { PageTitle } from '@/shared/ui/PageTitle';
import { notify } from '@/shared/ui/toast';
import { useCreateCustomer } from '../api/mutations';
import type { CustomerDuplicate } from '../api/types';
import { BackLink } from '@/shared/ui/BackLink';
import { CustomerForm } from '../components/CustomerForm';
import { DuplicateWarning } from '@/shared/ui/DuplicateWarning';
import { type CustomerFormValues, EMPTY_CUSTOMER, toCreatePayload } from '../schemas/customer-schema';

interface PendingDuplicate {
  message: string;
  duplicates: CustomerDuplicate[];
  values: CustomerFormValues;
}

export default function CustomerCreatePage() {
  const { t } = useTranslation('customers');
  const navigate = useNavigate();
  const create = useCreateCustomer();
  const getErrorMessage = useErrorMessage();
  const [pending, setPending] = useState<PendingDuplicate | null>(null);

  const save = async (values: CustomerFormValues, confirmDuplicate: boolean) => {
    const customer = await create.mutateAsync({ ...toCreatePayload(values), confirmDuplicate });
    notify.success(t('form.created'));
    void navigate(`/clients/${customer.id}`, { replace: true });
  };

  const onSubmit = async (values: CustomerFormValues) => {
    try {
      await save(values, false);
    } catch (error) {
      // 409 : client semblable, l'utilisateur décide de créer quand même ou non
      if (error instanceof ApiError && error.status === 409) {
        setPending({ message: error.message, duplicates: readDuplicates(error), values });
        return;
      }
      throw error;
    }
  };

  return (
    <>
      <PageTitle title={t('form.createTitle')} />
      <BackLink to="/clients" label={t('detail.back')} />
      <PageHeader title={t('form.createTitle')} />
      <div className="max-w-4xl">
        <CustomerForm
          mode="create"
          defaultValues={EMPTY_CUSTOMER}
          onSubmit={onSubmit}
          cancelHref="/clients"
          submitting={create.isPending && pending === null}
          notice={
            pending && (
              <DuplicateWarning
                message={pending.message}
                duplicates={pending.duplicates}
                pending={create.isPending}
                hrefFor={(id) => `/clients/${id}`}
                labels={{
                  title: t('form.duplicates.title'),
                  open: t('form.duplicates.open'),
                  cancel: t('form.duplicates.cancel'),
                  confirm: t('form.duplicates.confirm'),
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
