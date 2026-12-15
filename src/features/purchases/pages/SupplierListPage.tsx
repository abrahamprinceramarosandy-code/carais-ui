import { Plus, Truck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { useUrlListState } from '@/shared/hooks/useUrlListState';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { Card } from '@/shared/ui/Card';
import { ExportCsvButton } from '@/shared/ui/ExportCsvButton';
import { PageTitle } from '@/shared/ui/PageTitle';
import { PagedListBody } from '@/shared/ui/PagedListBody';
import { fetchSuppliers, useSuppliers } from '../api/queries';
import { PurchasesHeader } from '../components/PurchasesHeader';
import { SupplierTable } from '../components/PurchaseTables';
import { SupplierFilters } from '../components/SupplierFilters';
import { usePurchaseCsv } from '../hooks/usePurchaseCsv';
import { supplierListCodec, toSupplierQuery } from '../hooks/purchase-list-params';

export default function SupplierListPage() {
  const { t } = useTranslation('purchases');
  const online = useOnlineStatus();
  const { role } = useCurrentUser();
  const canEdit = can(role, 'purchases.edit');
  const { state, update } = useUrlListState(supplierListCodec);
  const query = toSupplierQuery(state);
  const suppliers = useSuppliers(query);
  const csv = usePurchaseCsv();
  const exportButton = (
    <ExportCsvButton
      fileName="fournisseurs"
      columns={csv.suppliers}
      fetchPage={(page, pageSize) => fetchSuppliers({ ...query, page, pageSize })}
      disabled={!suppliers.data?.total}
    />
  );
  const items = suppliers.data?.items ?? [];

  const newButton = (variant: 'primary' | 'secondary') =>
    canEdit ? (
      <ButtonLink to="/achats/fournisseurs/nouveau" variant={variant} disabled={!online}>
        <Plus aria-hidden className="size-4.5" strokeWidth={2} />
        {t('suppliers.list.add')}
      </ButtonLink>
    ) : undefined;

  return (
    <>
      <PageTitle title={t('suppliers.list.title')} />
      <PurchasesHeader
        actions={
          <>
            {exportButton}
            {newButton('primary')}
          </>
        }
      />
      <Card className="overflow-hidden">
        <SupplierFilters state={state} update={update} showClear={items.length > 0} />
        <PagedListBody
          query={suppliers}
          filtered={supplierListCodec.hasFilters(state)}
          noResultsTitle={t('suppliers.list.noResults')}
          onClearFilters={() => {
            update({ q: '', city: '', status: 'active' });
          }}
          onPageChange={(page) => {
            update({ page });
          }}
          errorTitle={t('suppliers.list.error')}
          empty={{
            icon: Truck,
            title: t('suppliers.list.empty.title'),
            description: t('suppliers.list.empty.description'),
            action: newButton('secondary'),
          }}
        >
          <SupplierTable rows={items} isLoading={suppliers.isPending} />
        </PagedListBody>
      </Card>
    </>
  );
}
