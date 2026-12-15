import { Truck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/shared/auth/session';
import { useUrlListState } from '@/shared/hooks/useUrlListState';
import { useSalesReps } from '@/shared/reference/queries';
import { Card } from '@/shared/ui/Card';
import { ExportCsvButton } from '@/shared/ui/ExportCsvButton';
import { PageTitle } from '@/shared/ui/PageTitle';
import { fetchDeliveryNotes, useDeliveryNotes } from '../api/queries';
import { DocumentFilters } from '../components/DocumentFilters';
import { PagedListBody } from '@/shared/ui/PagedListBody';
import { SalesHeader } from '../components/SalesHeader';
import { DeliveryNoteTable } from '../components/SalesTables';
import { useSalesCsv } from '../hooks/useSalesCsv';
import { deliveryListCodec, toDeliveryQuery } from '../hooks/sales-list-params';

/** Bons de livraison : ils se préparent depuis une commande (« Préparer la livraison »). */
export default function DeliveryNoteListPage() {
  const { t } = useTranslation('sales');
  const { role } = useCurrentUser();
  // Filtre par commercial : administrateur et gestionnaire (comme les commandes et factures)
  const showSalesRep = role === 'ADMIN' || role === 'MANAGER';
  const { state, update } = useUrlListState(deliveryListCodec);
  const query = toDeliveryQuery(state);
  const notes = useDeliveryNotes(query);
  const csv = useSalesCsv();
  const exportButton = (
    <ExportCsvButton
      fileName="livraisons"
      columns={csv.deliveryNotes}
      fetchPage={(page, pageSize) => fetchDeliveryNotes({ ...query, page, pageSize })}
      disabled={!notes.data?.total}
    />
  );
  const salesReps = useSalesReps(showSalesRep);
  const items = notes.data?.items ?? [];

  return (
    <>
      <PageTitle title={t('deliveries.list.title')} />
      <SalesHeader actions={exportButton} />
      <Card className="overflow-hidden">
        <DocumentFilters
          state={state}
          update={update}
          searchLabel={t('deliveries.list.search')}
          searchPlaceholder={t('deliveries.list.searchPlaceholder')}
          statusLabel={t('lists.filters.status')}
          allStatusesLabel={t('lists.filters.allStatuses')}
          statusOptions={deliveryListCodec.statuses.map((value) => ({
            value,
            label: t(`deliveries.list.statuses.${value}`),
            count: notes.data?.counts[value],
          }))}
          allCount={notes.data?.counts.all}
          salesReps={showSalesRep ? (salesReps.data ?? []) : undefined}
          showClear={items.length > 0}
          hasFilters={deliveryListCodec.hasFilters(state)}
          onClear={() => {
            update(deliveryListCodec.defaults);
          }}
        />
        <PagedListBody
          query={notes}
          filtered={deliveryListCodec.hasFilters(state)}
          onClearFilters={() => {
            update(deliveryListCodec.defaults);
          }}
          onPageChange={(page) => {
            update({ page });
          }}
          errorTitle={t('deliveries.list.error')}
          empty={{
            icon: Truck,
            title: t('deliveries.list.empty.title'),
            description: t('deliveries.list.empty.description'),
          }}
        >
          <DeliveryNoteTable rows={items} isLoading={notes.isPending} />
        </PagedListBody>
      </Card>
    </>
  );
}
