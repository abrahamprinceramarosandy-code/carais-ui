import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { ApiError } from '@/shared/api/errors';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PageHeader } from '@/shared/ui/PageHeader';
import { PageTitle } from '@/shared/ui/PageTitle';
import { FormSkeleton } from '@/shared/ui/FormSkeleton';
import { notify } from '@/shared/ui/toast';
import { useUpdateCustomer } from '../api/mutations';
import { useCustomer } from '../api/queries';
import { BackLink } from '@/shared/ui/BackLink';
import { CustomerForm } from '../components/CustomerForm';
import { CustomerNotFound } from '../components/CustomerNotFound';
import { type CustomerFormValues, customerToFormValues, toUpdatePayload } from '../schemas/customer-schema';

export default function CustomerEditPage() {
  const { t } = useTranslation('customers');
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const getErrorMessage = useErrorMessage();
  const { role } = useCurrentUser();
  const customer = useCustomer(id);
  const update = useUpdateCustomer(id);
  const detailHref = `/clients/${id}`;

  if (customer.error instanceof ApiError && customer.error.status === 404) return <CustomerNotFound />;

  const onSubmit = async (values: CustomerFormValues) => {
    await update.mutateAsync(
      toUpdatePayload(values, { salesRepLocked: !can(role, 'customers.assignSalesRep') }),
    );
    notify.success(t('form.updated'));
    void navigate(detailHref, { replace: true });
  };

  return (
    <>
      <PageTitle title={t('form.editTitle')} />
      <BackLink to={detailHref} label={customer.data?.name ?? t('detail.back')} />
      <PageHeader title={t('form.editTitle')} />
      {customer.isPending ? (
        <FormSkeleton />
      ) : customer.isError ? (
        <ErrorState
          title={t('detail.error')}
          message={getErrorMessage(customer.error)}
          onRetry={() => void customer.refetch()}
          retrying={customer.isRefetching}
        />
      ) : (
        <div className="max-w-4xl">
          <CustomerForm
            mode="edit"
            defaultValues={customerToFormValues(customer.data)}
            salesRepName={customer.data.salesRep?.fullName}
            onSubmit={onSubmit}
            cancelHref={detailHref}
            submitting={update.isPending}
          />
        </div>
      )}
    </>
  );
}
