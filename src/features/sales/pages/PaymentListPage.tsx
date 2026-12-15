import { HandCoins } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useMoney } from '@/shared/hooks/useMoney';
import { useUrlListState } from '@/shared/hooks/useUrlListState';
import { Card } from '@/shared/ui/Card';
import { ExportCsvButton } from '@/shared/ui/ExportCsvButton';
import { PageTitle } from '@/shared/ui/PageTitle';
import { fetchPayments, usePayments } from '../api/queries';
import { DocumentFilters } from '../components/DocumentFilters';
import { PagedListBody } from '@/shared/ui/PagedListBody';
import { SalesHeader } from '../components/SalesHeader';
import { PaymentTable } from '../components/SalesTables';
import { useSalesCsv } from '../hooks/useSalesCsv';
import { paymentListCodec, toPaymentQuery } from '../hooks/sales-list-params';

export default function PaymentListPage() {
  const { t } = useTranslation('sales');
  const { t: tc } = useTranslation();
  const money = useMoney();
  const { state, update } = useUrlListState(paymentListCodec);
  const query = toPaymentQuery(state);
  const payments = usePayments(query);
  const csv = useSalesCsv();
  const exportButton = (
    <ExportCsvButton
      fileName="paiements"
      columns={csv.payments}
      fetchPage={(page, pageSize) => fetchPayments({ ...query, page, pageSize })}
      disabled={!payments.data?.total}
    />
  );
  const items = payments.data?.items ?? [];

  return (
    <>
      <PageTitle title={t('payments.list.title')} />
      <SalesHeader actions={exportButton} />
      <Card className="overflow-hidden">
        <DocumentFilters
          state={state}
          update={update}
          searchLabel={t('payments.list.search')}
          searchPlaceholder={t('payments.list.searchPlaceholder')}
          statusLabel={t('payments.list.method')}
          allStatusesLabel={t('payments.list.allMethods')}
          statusOptions={paymentListCodec.statuses.map((value) => ({
            value,
            label: tc(`paymentMethods.${value}`),
          }))}
          statusControl="select"
          showClear={items.length > 0}
          hasFilters={paymentListCodec.hasFilters(state)}
          onClear={() => {
            update(paymentListCodec.defaults);
          }}
        />
        <PagedListBody
          query={payments}
          filtered={paymentListCodec.hasFilters(state)}
          onClearFilters={() => {
            update(paymentListCodec.defaults);
          }}
          onPageChange={(page) => {
            update({ page });
          }}
          errorTitle={t('payments.list.error')}
          empty={{
            icon: HandCoins,
            title: t('payments.list.empty.title'),
            description: t('payments.list.empty.description'),
          }}
          footer={
            payments.data && (
              <div className="flex flex-col gap-0.5 border-t border-border-subtle px-4 py-3 md:px-5">
                <p className="text-md font-semibold text-text tabular-nums">
                  {t('payments.list.total', { amount: money.format(payments.data.totalAmount) })}
                </p>
                <p className="text-xs text-text-secondary">{t('payments.list.totalHint')}</p>
              </div>
            )
          }
        >
          <PaymentTable rows={items} isLoading={payments.isPending} />
        </PagedListBody>
      </Card>
    </>
  );
}
