import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams, useSearchParams } from 'react-router';
import { ApiError } from '@/shared/api/errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { Card } from '@/shared/ui/Card';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PageTitle } from '@/shared/ui/PageTitle';
import { Skeleton } from '@/shared/ui/Skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/Tabs';
import { notify } from '@/shared/ui/toast';
import { useUpdateCustomer } from '../api/mutations';
import { useCustomer } from '../api/queries';
import { BackLink } from '@/shared/ui/BackLink';
import { CustomerBalanceCards } from '../components/CustomerBalanceCards';
import { CustomerContactsTab } from '../components/CustomerContactsTab';
import { CustomerHeader } from '../components/CustomerHeader';
import { CustomerHistoryTab } from '../components/CustomerHistoryTab';
import { CustomerInfoTab } from '../components/CustomerInfoTab';
import { CustomerNotFound } from '../components/CustomerNotFound';

// Onglet actif dans l'URL (?onglet=)
const TABS = { informations: 'info', contacts: 'contacts', historique: 'history' } as const;
type TabSlug = keyof typeof TABS;
const isTabSlug = (value: string | null): value is TabSlug => value !== null && value in TABS;

function DetailSkeleton() {
  return (
    <div aria-busy className="flex flex-col gap-4">
      <Skeleton className="h-32 w-full rounded-card" />
      <div className="grid gap-4 md:grid-cols-3">
        <Skeleton className="h-24 rounded-card" />
        <Skeleton className="h-24 rounded-card" />
        <Skeleton className="h-24 rounded-card" />
      </div>
      <Skeleton className="h-72 w-full rounded-card" />
    </div>
  );
}

export default function CustomerDetailPage() {
  const { t } = useTranslation('customers');
  const { id = '' } = useParams();
  const user = useCurrentUser();
  const getErrorMessage = useErrorMessage();
  const [params, setParams] = useSearchParams();
  const customer = useCustomer(id);
  const update = useUpdateCustomer(id);
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);
  const canEdit = can(user.role, 'customers.edit');
  const canCreateQuote = can(user.role, 'sales.edit');

  const tabParam = params.get('onglet');
  const tab: TabSlug = isTabSlug(tabParam) ? tabParam : 'informations';

  if (customer.error instanceof ApiError && customer.error.status === 404) return <CustomerNotFound />;

  const setActive = (isActive: boolean) => {
    if (!customer.data) return;
    update.mutate(
      { isActive },
      {
        onSuccess: () => {
          notify.success(isActive ? t('detail.reactivated') : t('detail.deactivated'));
          setConfirmDeactivate(false);
        },
        onError: (error) => {
          if (isActive) notify.error(getErrorMessage(error));
        },
      },
    );
  };

  return (
    <>
      <PageTitle title={customer.data?.name ?? t('list.title')} />
      <BackLink to="/clients" label={t('detail.back')} />
      {customer.isPending ? (
        <DetailSkeleton />
      ) : customer.isError ? (
        <ErrorState
          title={t('detail.error')}
          message={getErrorMessage(customer.error)}
          onRetry={() => void customer.refetch()}
          retrying={customer.isRefetching}
        />
      ) : (
        <div className="flex flex-col gap-4">
          <CustomerHeader
            customer={customer.data}
            canEdit={canEdit}
            canCreateQuote={canCreateQuote && customer.data.isActive}
            toggling={update.isPending && !confirmDeactivate}
            onToggleActive={() => {
              if (customer.data.isActive) {
                update.reset();
                setConfirmDeactivate(true);
              } else {
                setActive(true);
              }
            }}
          />
          <CustomerBalanceCards customer={customer.data} />
          <Card className="overflow-hidden">
            <Tabs
              value={tab}
              onValueChange={(value) => {
                setParams(value === 'informations' ? {} : { onglet: value }, { replace: true });
              }}
            >
              <TabsList aria-label={customer.data.name}>
                <TabsTrigger value="informations">{t('detail.tabs.info')}</TabsTrigger>
                <TabsTrigger value="contacts">
                  {t('detail.tabs.contacts')}
                  <span className="rounded-pill bg-neutral-bg px-1.5 text-xs font-semibold text-neutral-fg tabular-nums">
                    {customer.data.contacts.length}
                  </span>
                </TabsTrigger>
                <TabsTrigger value="historique">{t('detail.tabs.history')}</TabsTrigger>
              </TabsList>
              <TabsContent value="informations">
                <CustomerInfoTab customer={customer.data} />
              </TabsContent>
              <TabsContent value="contacts">
                <CustomerContactsTab customerId={id} contacts={customer.data.contacts} canEdit={canEdit} />
              </TabsContent>
              <TabsContent value="historique">
                <CustomerHistoryTab
                  customerId={id}
                  canViewSales={can(user.role, 'sales.view')}
                  canCreateQuote={canCreateQuote}
                />
              </TabsContent>
            </Tabs>
          </Card>
        </div>
      )}

      <ConfirmDialog
        open={confirmDeactivate}
        onOpenChange={setConfirmDeactivate}
        title={t('detail.deactivateConfirm.title')}
        message={t('detail.deactivateConfirm.message')}
        confirmLabel={t('detail.deactivateConfirm.confirm')}
        tone="danger"
        pending={update.isPending}
        error={update.error ? getErrorMessage(update.error) : null}
        onConfirm={() => {
          setActive(false);
        }}
      />
    </>
  );
}
