import { Plus, ReceiptText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { useMoney } from '@/shared/hooks/useMoney';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { useUrlListState } from '@/shared/hooks/useUrlListState';
import { useSalesReps } from '@/shared/reference/queries';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { Card } from '@/shared/ui/Card';
import { ExportCsvButton } from '@/shared/ui/ExportCsvButton';
import { PageTitle } from '@/shared/ui/PageTitle';
import { fetchInvoices, useInvoices } from '../api/queries';
import { DocumentFilters } from '../components/DocumentFilters';
import { PagedListBody } from '@/shared/ui/PagedListBody';
import { SalesHeader } from '../components/SalesHeader';
import { InvoiceTable } from '../components/SalesTables';
import { useSalesCsv } from '../hooks/useSalesCsv';
import { invoiceFilterCount, invoiceListCodec, toInvoiceQuery } from '../hooks/sales-list-params';
import { SelectionTotals } from '@/shared/ui/SelectionTotals';

export default function InvoiceListPage() {
  const { t } = useTranslation('sales');
  const online = useOnlineStatus();
  const money = useMoney();
  const { role } = useCurrentUser();
  const canEdit = can(role, 'sales.edit');
  const showSalesRep = role === 'ADMIN' || role === 'MANAGER';
  const { state, update } = useUrlListState(invoiceListCodec);
  const query = toInvoiceQuery(state);
  const invoices = useInvoices(query);
  const csv = useSalesCsv();
  const exportButton = (
    <ExportCsvButton
      fileName="factures"
      columns={csv.invoices(showSalesRep)}
      fetchPage={(page, pageSize) => fetchInvoices({ ...query, page, pageSize })}
      disabled={!invoices.data?.total}
    />
  );
  const salesReps = useSalesReps(showSalesRep);
  const items = invoices.data?.items ?? [];
  const totals = invoices.data?.totals;

  const newButton = canEdit ? (
    <ButtonLink to="/ventes/factures/nouvelle" disabled={!online}>
      <Plus aria-hidden className="size-4.5" strokeWidth={2} />
      {t('invoices.list.new')}
    </ButtonLink>
  ) : null;

  return (
    <>
      <PageTitle title={t('invoices.list.title')} />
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
          searchLabel={t('invoices.list.search')}
          searchPlaceholder={t('invoices.list.searchPlaceholder')}
          statusLabel={t('lists.filters.status')}
          allStatusesLabel={t('lists.filters.allStatuses')}
          statusOptions={invoiceListCodec.statuses.map((value) => ({
            value,
            label: t(`invoices.list.statuses.${value}`),
            count: invoiceFilterCount(invoices.data?.counts, value),
          }))}
          allCount={invoices.data?.counts.all}
          salesReps={showSalesRep ? (salesReps.data ?? []) : undefined}
          showClear={items.length > 0}
          hasFilters={invoiceListCodec.hasFilters(state)}
          onClear={() => {
            update(invoiceListCodec.defaults);
          }}
        />
        <PagedListBody
          query={invoices}
          filtered={invoiceListCodec.hasFilters(state)}
          onClearFilters={() => {
            update(invoiceListCodec.defaults);
          }}
          onPageChange={(page) => {
            update({ page });
          }}
          errorTitle={t('invoices.list.error')}
          empty={{
            icon: ReceiptText,
            title: t('invoices.list.empty.title'),
            description: t('invoices.list.empty.description'),
            action: canEdit ? (
              <ButtonLink to="/ventes/factures/nouvelle" variant="secondary" disabled={!online}>
                {t('invoices.list.empty.action')}
              </ButtonLink>
            ) : undefined,
          }}
          footer={
            totals && (
              <SelectionTotals
                summary={t('invoices.list.totals', {
                  total: money.format(totals.total),
                  balance: money.format(totals.balanceDue),
                })}
                hint={t('invoices.list.totalsHint')}
              />
            )
          }
        >
          <InvoiceTable rows={items} isLoading={invoices.isPending} showSalesRep={showSalesRep} />
        </PagedListBody>
      </Card>
    </>
  );
}
