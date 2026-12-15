import { PackageCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useUrlListState } from '@/shared/hooks/useUrlListState';
import { Card } from '@/shared/ui/Card';
import { ExportCsvButton } from '@/shared/ui/ExportCsvButton';
import { PageTitle } from '@/shared/ui/PageTitle';
import { PagedListBody } from '@/shared/ui/PagedListBody';
import { fetchGoodsReceipts, useGoodsReceipts } from '../api/queries';
import { PurchaseFilters } from '../components/PurchaseFilters';
import { PurchasesHeader } from '../components/PurchasesHeader';
import { ReceiptTable } from '../components/PurchaseTables';
import { usePurchaseCsv } from '../hooks/usePurchaseCsv';
import { receiptListCodec, toReceiptQuery } from '../hooks/purchase-list-params';

/** Réceptions de marchandise : elles se font depuis un bon de commande envoyé (« Réceptionner »). */
export default function GoodsReceiptListPage() {
  const { t } = useTranslation('purchases');
  const { state, update } = useUrlListState(receiptListCodec);
  const query = toReceiptQuery(state);
  const receipts = useGoodsReceipts(query);
  const csv = usePurchaseCsv();
  const exportButton = (
    <ExportCsvButton
      fileName="receptions"
      columns={csv.receipts}
      fetchPage={(page, pageSize) => fetchGoodsReceipts({ ...query, page, pageSize })}
      disabled={!receipts.data?.total}
    />
  );
  const items = receipts.data?.items ?? [];
  const filtered = receiptListCodec.hasFilters(state);
  const clear = () => {
    update(receiptListCodec.defaults);
  };

  return (
    <>
      <PageTitle title={t('receipts.list.title')} />
      <PurchasesHeader actions={exportButton} />
      <Card className="overflow-hidden">
        <PurchaseFilters
          state={state}
          update={update}
          searchLabel={t('receipts.list.search')}
          searchPlaceholder={t('receipts.list.searchPlaceholder')}
          statusOptions={receiptListCodec.statuses.map((value) => ({
            value,
            label: t(`receipts.list.statuses.${value}`),
          }))}
          withPeriod
          showClear={items.length > 0}
          hasFilters={filtered}
          onClear={clear}
        />
        <PagedListBody
          query={receipts}
          filtered={filtered}
          onClearFilters={clear}
          onPageChange={(page) => {
            update({ page });
          }}
          errorTitle={t('receipts.list.error')}
          empty={{
            icon: PackageCheck,
            title: t('receipts.list.empty.title'),
            description: t('receipts.list.empty.description'),
          }}
        >
          <ReceiptTable rows={items} isLoading={receipts.isPending} />
        </PagedListBody>
      </Card>
    </>
  );
}
