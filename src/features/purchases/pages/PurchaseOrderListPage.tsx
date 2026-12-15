import { ClipboardList, Plus } from 'lucide-react';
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
import { fetchPurchaseOrders, usePurchaseOrders } from '../api/queries';
import { PurchaseFilters } from '../components/PurchaseFilters';
import { PurchasesHeader } from '../components/PurchasesHeader';
import { PurchaseOrderTable } from '../components/PurchaseTables';
import { usePurchaseCsv } from '../hooks/usePurchaseCsv';
import { purchaseOrderListCodec, toPurchaseOrderQuery } from '../hooks/purchase-list-params';
import { SelectionTotals } from '@/shared/ui/SelectionTotals';
import { useMoney } from '@/shared/hooks/useMoney';

/** Bons de commande fournisseur : le magasinier les consulte pour réceptionner. */
export default function PurchaseOrderListPage() {
  const { t } = useTranslation('purchases');
  const money = useMoney();
  const { t: tc } = useTranslation();
  const online = useOnlineStatus();
  const { role } = useCurrentUser();
  const canEdit = can(role, 'purchases.edit');
  const { state, update } = useUrlListState(purchaseOrderListCodec);
  const query = toPurchaseOrderQuery(state);
  const orders = usePurchaseOrders(query);
  const csv = usePurchaseCsv();
  const exportButton = (
    <ExportCsvButton
      fileName="bons-de-commande"
      columns={csv.orders}
      fetchPage={(page, pageSize) => fetchPurchaseOrders({ ...query, page, pageSize })}
      disabled={!orders.data?.total}
    />
  );
  const items = orders.data?.items ?? [];
  const filtered = purchaseOrderListCodec.hasFilters(state);
  const clear = () => {
    update(purchaseOrderListCodec.defaults);
  };

  const newButton = (variant: 'primary' | 'secondary') =>
    canEdit ? (
      <ButtonLink to="/achats/bons-de-commande/nouveau" variant={variant} disabled={!online}>
        <Plus aria-hidden className="size-4.5" strokeWidth={2} />
        {t('orders.list.add')}
      </ButtonLink>
    ) : undefined;

  return (
    <>
      <PageTitle title={t('orders.list.title')} />
      <PurchasesHeader
        actions={
          <>
            {exportButton}
            {newButton('primary')}
          </>
        }
      />
      <Card className="overflow-hidden">
        <PurchaseFilters
          state={state}
          update={update}
          searchLabel={t('orders.list.search')}
          searchPlaceholder={t('orders.list.searchPlaceholder')}
          statusOptions={purchaseOrderListCodec.statuses.map((value) => ({
            value,
            label: t(`orders.list.statuses.${value}`),
            count: orders.data?.counts[value],
          }))}
          allCount={orders.data?.counts.all}
          withPeriod
          showClear={items.length > 0}
          hasFilters={filtered}
          onClear={clear}
        />
        <PagedListBody
          query={orders}
          filtered={filtered}
          onClearFilters={clear}
          onPageChange={(page) => {
            update({ page });
          }}
          errorTitle={t('orders.list.error')}
          empty={{
            icon: ClipboardList,
            title: t('orders.list.empty.title'),
            description: t('orders.list.empty.description'),
            action: newButton('secondary'),
          }}
          footer={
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
          <PurchaseOrderTable rows={items} isLoading={orders.isPending} />
        </PagedListBody>
      </Card>
    </>
  );
}
