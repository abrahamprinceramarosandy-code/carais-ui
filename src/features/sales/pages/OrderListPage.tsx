import { Plus, ShoppingBag } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { useUrlListState } from '@/shared/hooks/useUrlListState';
import { useSalesReps } from '@/shared/reference/queries';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { Card } from '@/shared/ui/Card';
import { ExportCsvButton } from '@/shared/ui/ExportCsvButton';
import { PageTitle } from '@/shared/ui/PageTitle';
import { fetchSalesOrders, useSalesOrders } from '../api/queries';
import { DocumentFilters } from '../components/DocumentFilters';
import { PagedListBody } from '@/shared/ui/PagedListBody';
import { SalesHeader } from '../components/SalesHeader';
import { OrderTable } from '../components/SalesTables';
import { useSalesCsv } from '../hooks/useSalesCsv';
import { orderListCodec, toOrderQuery } from '../hooks/sales-list-params';
import { SelectionTotals } from '@/shared/ui/SelectionTotals';
import { useMoney } from '@/shared/hooks/useMoney';

export default function OrderListPage() {
  const { t } = useTranslation('sales');
  const money = useMoney();
  const { t: tc } = useTranslation();
  const online = useOnlineStatus();
  const { role } = useCurrentUser();
  const canEdit = can(role, 'sales.edit');
  // Filtre par commercial : administrateur et gestionnaire (le commercial ne voit que ses commandes)
  const showSalesRep = role === 'ADMIN' || role === 'MANAGER';
  const { state, update } = useUrlListState(orderListCodec);
  const query = toOrderQuery(state);
  const orders = useSalesOrders(query);
  const csv = useSalesCsv();
  const exportButton = (
    <ExportCsvButton
      fileName="commandes"
      columns={csv.orders(showSalesRep)}
      fetchPage={(page, pageSize) => fetchSalesOrders({ ...query, page, pageSize })}
      disabled={!orders.data?.total}
    />
  );
  const salesReps = useSalesReps(showSalesRep);
  const items = orders.data?.items ?? [];

  const newButton = canEdit ? (
    <ButtonLink to="/ventes/commandes/nouvelle" disabled={!online}>
      <Plus aria-hidden className="size-4.5" strokeWidth={2} />
      {t('orders.list.new')}
    </ButtonLink>
  ) : null;

  return (
    <>
      <PageTitle title={t('orders.list.title')} />
      <SalesHeader
        actions={
          <>
            {exportButton}
            {newButton}
          </>
        }
      />
      <Card className="overflow-hidden">
        <DocumentFilters
          state={state}
          update={update}
          searchLabel={t('orders.list.search')}
          searchPlaceholder={t('orders.list.searchPlaceholder')}
          statusLabel={t('lists.filters.status')}
          allStatusesLabel={t('lists.filters.allStatuses')}
          statusOptions={orderListCodec.statuses.map((value) => ({
            value,
            label: t(`orders.list.statuses.${value}`),
            count: orders.data?.counts[value],
          }))}
          allCount={orders.data?.counts.all}
          salesReps={showSalesRep ? (salesReps.data ?? []) : undefined}
          showClear={items.length > 0}
          hasFilters={orderListCodec.hasFilters(state)}
          onClear={() => {
            update(orderListCodec.defaults);
          }}
        />
        <PagedListBody
          query={orders}
          filtered={orderListCodec.hasFilters(state)}
          onClearFilters={() => {
            update(orderListCodec.defaults);
          }}
          onPageChange={(page) => {
            update({ page });
          }}
          errorTitle={t('orders.list.error')}
          empty={{
            icon: ShoppingBag,
            title: t('orders.list.empty.title'),
            description: t('orders.list.empty.description'),
            action: canEdit ? (
              <ButtonLink to="/ventes/commandes/nouvelle" variant="secondary" disabled={!online}>
                {t('orders.list.empty.action')}
              </ButtonLink>
            ) : undefined,
          }}
          footer={
            // Null pour le magasinier (pas de montants de vente)
            orders.data?.totals && (
              <SelectionTotals
                summary={t('orders.list.totals', {
                  count: orders.data.totals.count,
                  total: money.format(orders.data.totals.total),
                })}
                hint={state.status ? tc('lists.totalsFiltered') : t('orders.list.totalsHint')}
              />
            )
          }
        >
          <OrderTable rows={items} isLoading={orders.isPending} showSalesRep={showSalesRep} />
        </PagedListBody>
      </Card>
    </>
  );
}
