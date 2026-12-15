import { Plus, SearchX, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { cn } from '@/shared/lib/cn';
import { LIST_PAGE_SIZE } from '@/shared/lib/url-list';
import { useSalesReps } from '@/shared/reference/queries';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { Card } from '@/shared/ui/Card';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ExportCsvButton } from '@/shared/ui/ExportCsvButton';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PageHeader } from '@/shared/ui/PageHeader';
import { PageTitle } from '@/shared/ui/PageTitle';
import { Pagination } from '@/shared/ui/Pagination';
import { fetchCustomers, useCustomers } from '../api/queries';
import { CustomerFilters } from '../components/CustomerFilters';
import { CustomerTable } from '../components/CustomerTable';
import { CLEARED_FILTERS, hasActiveFilters, isCustomerSort } from '../hooks/list-params';
import { useCustomerCsv } from '../hooks/useCustomerCsv';
import { useCustomerListParams } from '../hooks/useCustomerListParams';

export default function CustomerListPage() {
  const { t } = useTranslation('customers');
  const user = useCurrentUser();
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const { state, query, update } = useCustomerListParams();
  const customers = useCustomers(query);
  const salesReps = useSalesReps();
  const canEdit = can(user.role, 'customers.edit');
  const csvColumns = useCustomerCsv();

  const newCustomerLink = canEdit ? (
    <ButtonLink to="/clients/nouveau" disabled={!online}>
      <Plus aria-hidden className="size-4.5" strokeWidth={2} />
      {t('list.new')}
    </ButtonLink>
  ) : null;

  const onSortChange = (key: string) => {
    if (!isCustomerSort(key)) return;
    const order = state.sort === key && state.order === 'asc' ? 'desc' : 'asc';
    update({ sort: key, order });
  };

  const items = customers.data?.items ?? [];
  const filtered = hasActiveFilters(state);
  const showEmptyResults = !customers.isPending && !customers.isError && items.length === 0 && filtered;

  let body;
  if (customers.isError && !customers.data) {
    body = (
      <ErrorState
        title={t('list.error')}
        message={getErrorMessage(customers.error)}
        onRetry={() => void customers.refetch()}
        retrying={customers.isRefetching}
      />
    );
  } else if (!customers.isPending && items.length === 0) {
    body = filtered ? (
      <EmptyState
        icon={SearchX}
        title={t('list.noResults.title')}
        description={t('list.noResults.description')}
        action={
          <Button
            variant="secondary"
            onClick={() => {
              update(CLEARED_FILTERS);
            }}
          >
            {t('list.filters.clear')}
          </Button>
        }
      />
    ) : (
      <EmptyState
        icon={Users}
        title={t('list.empty.title')}
        description={t('list.empty.description')}
        action={
          canEdit ? (
            <ButtonLink to="/clients/nouveau" variant="secondary" disabled={!online}>
              {t('list.empty.action')}
            </ButtonLink>
          ) : undefined
        }
      />
    );
  } else {
    body = (
      <div className={cn('transition-opacity', customers.isPlaceholderData && 'opacity-60')}>
        <CustomerTable
          customers={items}
          isLoading={customers.isPending}
          sort={{ key: state.sort, order: state.order }}
          onSortChange={onSortChange}
        />
        {customers.data && (
          <Pagination
            page={customers.data.page}
            pageSize={customers.data.pageSize || LIST_PAGE_SIZE}
            total={customers.data.total}
            onPageChange={(page) => {
              update({ page });
              window.scrollTo({ top: 0 });
            }}
          />
        )}
      </div>
    );
  }

  return (
    <>
      <PageTitle title={t('list.title')} />
      <PageHeader
        title={t('list.title')}
        description={t('list.description')}
        actions={
          <>
            <ExportCsvButton
              fileName="clients"
              columns={csvColumns}
              fetchPage={(page, pageSize) => fetchCustomers({ ...query, page, pageSize })}
              disabled={!customers.data?.total}
            />
            {newCustomerLink}
          </>
        }
      />
      <Card className="overflow-hidden">
        <CustomerFilters
          state={state}
          update={update}
          salesReps={salesReps.data ?? []}
          showClear={!showEmptyResults}
        />
        {body}
      </Card>
    </>
  );
}
