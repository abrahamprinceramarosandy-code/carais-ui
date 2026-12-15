import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams, useSearchParams } from 'react-router';
import { ApiError } from '@/shared/api/errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { ContactList } from '@/shared/contacts/ContactList';
import { BackLink } from '@/shared/ui/BackLink';
import { Card } from '@/shared/ui/Card';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PageTitle } from '@/shared/ui/PageTitle';
import { Skeleton } from '@/shared/ui/Skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/Tabs';
import { notify } from '@/shared/ui/toast';
import { useDeleteSupplierContact, useSaveSupplierContact, useUpdateSupplier } from '../api/mutations';
import { useSupplier } from '../api/queries';
import { PurchaseNotFound } from '../components/PurchaseNotFound';
import { SupplierHeader } from '../components/SupplierHeader';
import { SupplierHistoryTab } from '../components/SupplierHistoryTab';
import { SupplierInfoTab } from '../components/SupplierInfoTab';
import { SupplierProductsTab } from '../components/SupplierProductsTab';

// Onglet actif dans l'URL (?onglet=)
const TABS = ['informations', 'contacts', 'produits', 'historique'] as const;
type TabSlug = (typeof TABS)[number];
const isTabSlug = (value: string | null): value is TabSlug => TABS.some((tab) => tab === value);

function Count({ value }: { value: number }) {
  return (
    <span className="rounded-pill bg-neutral-bg px-1.5 text-xs font-semibold text-neutral-fg tabular-nums">
      {value}
    </span>
  );
}

export default function SupplierDetailPage() {
  const { t } = useTranslation('purchases');
  const { id = '' } = useParams();
  const { role } = useCurrentUser();
  const getErrorMessage = useErrorMessage();
  const [params, setParams] = useSearchParams();
  const supplier = useSupplier(id);
  const update = useUpdateSupplier(id);
  const saveContact = useSaveSupplierContact(id);
  const removeContact = useDeleteSupplierContact(id);
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);
  const canEdit = can(role, 'purchases.edit');

  const tabParam = params.get('onglet');
  const tab: TabSlug = isTabSlug(tabParam) ? tabParam : 'informations';

  if (supplier.error instanceof ApiError && supplier.error.status === 404) {
    return (
      <PurchaseNotFound
        title={t('suppliers.detail.notFound')}
        backTo="/achats/fournisseurs"
        backLabel={t('suppliers.detail.back')}
      />
    );
  }

  const setActive = (isActive: boolean) => {
    update.mutate(
      { isActive },
      {
        onSuccess: () => {
          notify.success(isActive ? t('suppliers.detail.reactivated') : t('suppliers.detail.deactivated'));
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
      <PageTitle title={supplier.data?.name ?? t('suppliers.list.title')} />
      <BackLink to="/achats/fournisseurs" label={t('suppliers.detail.back')} />
      {supplier.isPending ? (
        <div aria-busy className="flex flex-col gap-4">
          <Skeleton className="h-28 w-full rounded-card" />
          <Skeleton className="h-72 w-full rounded-card" />
        </div>
      ) : supplier.isError ? (
        <ErrorState
          title={t('suppliers.detail.error')}
          message={getErrorMessage(supplier.error)}
          onRetry={() => void supplier.refetch()}
          retrying={supplier.isRefetching}
        />
      ) : (
        <div className="flex flex-col gap-4">
          <SupplierHeader
            supplier={supplier.data}
            canEdit={canEdit}
            toggling={update.isPending && !confirmDeactivate}
            onToggleActive={() => {
              if (supplier.data.isActive) {
                update.reset();
                setConfirmDeactivate(true);
              } else {
                setActive(true);
              }
            }}
          />
          <Card className="overflow-hidden">
            <Tabs
              value={tab}
              onValueChange={(value) => {
                setParams(value === 'informations' ? {} : { onglet: value }, { replace: true });
              }}
            >
              <TabsList aria-label={t('suppliers.detail.tabs.label')}>
                <TabsTrigger value="informations">{t('suppliers.detail.tabs.info')}</TabsTrigger>
                <TabsTrigger value="contacts">
                  {t('suppliers.detail.tabs.contacts')}
                  <Count value={supplier.data.contacts.length} />
                </TabsTrigger>
                <TabsTrigger value="produits">
                  {t('suppliers.detail.tabs.products')}
                  <Count value={supplier.data.products.length} />
                </TabsTrigger>
                <TabsTrigger value="historique">{t('suppliers.detail.tabs.history')}</TabsTrigger>
              </TabsList>
              <TabsContent value="informations">
                <SupplierInfoTab supplier={supplier.data} />
              </TabsContent>
              <TabsContent value="contacts">
                <ContactList
                  contacts={supplier.data.contacts}
                  canEdit={canEdit}
                  onSave={(contactId, body) => saveContact.mutateAsync({ contactId, body })}
                  remove={removeContact}
                  emptyDescription={t('suppliers.detail.contactsEmpty')}
                  deleteMessage={(name) => t('suppliers.detail.contactDelete', { name })}
                />
              </TabsContent>
              <TabsContent value="produits">
                <SupplierProductsTab supplierId={id} products={supplier.data.products} canEdit={canEdit} />
              </TabsContent>
              <TabsContent value="historique">
                <SupplierHistoryTab supplierId={id} />
              </TabsContent>
            </Tabs>
          </Card>
        </div>
      )}

      <ConfirmDialog
        open={confirmDeactivate}
        onOpenChange={setConfirmDeactivate}
        title={t('suppliers.detail.confirmDeactivate.title', { name: supplier.data?.name ?? '' })}
        message={t('suppliers.detail.confirmDeactivate.message')}
        confirmLabel={t('suppliers.detail.confirmDeactivate.confirm')}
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
