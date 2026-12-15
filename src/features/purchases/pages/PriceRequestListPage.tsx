import { FileQuestion, Plus } from 'lucide-react';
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
import { fetchPriceRequests, usePriceRequests } from '../api/queries';
import { PurchaseFilters } from '../components/PurchaseFilters';
import { PurchasesHeader } from '../components/PurchasesHeader';
import { PriceRequestTable } from '../components/PurchaseTables';
import { usePurchaseCsv } from '../hooks/usePurchaseCsv';
import { priceRequestListCodec, toPriceRequestQuery } from '../hooks/purchase-list-params';

/** Demandes de prix : administrateur et gestionnaire ; le magasinier consulte. */
export default function PriceRequestListPage() {
  const { t } = useTranslation('purchases');
  const online = useOnlineStatus();
  const { role } = useCurrentUser();
  const canEdit = can(role, 'purchases.edit');
  const { state, update } = useUrlListState(priceRequestListCodec);
  const query = toPriceRequestQuery(state);
  const requests = usePriceRequests(query);
  const csv = usePurchaseCsv();
  const exportButton = (
    <ExportCsvButton
      fileName="demandes-de-prix"
      columns={csv.priceRequests}
      fetchPage={(page, pageSize) => fetchPriceRequests({ ...query, page, pageSize })}
      disabled={!requests.data?.total}
    />
  );
  const items = requests.data?.items ?? [];
  const filtered = priceRequestListCodec.hasFilters(state);
  const clear = () => {
    update(priceRequestListCodec.defaults);
  };

  const newButton = (variant: 'primary' | 'secondary') => (
    <ButtonLink to="/achats/demandes-de-prix/nouvelle" variant={variant} disabled={!online}>
      <Plus aria-hidden className="size-4.5" strokeWidth={2} />
      {t('priceRequests.list.add')}
    </ButtonLink>
  );

  return (
    <>
      <PageTitle title={t('priceRequests.list.title')} />
      <PurchasesHeader
        actions={
          <>
            {exportButton}
            {canEdit && newButton('primary')}
          </>
        }
      />
      <Card className="overflow-hidden">
        <PurchaseFilters
          state={state}
          update={update}
          searchLabel={t('priceRequests.list.search')}
          searchPlaceholder={t('priceRequests.list.searchPlaceholder')}
          statusOptions={priceRequestListCodec.statuses.map((value) => ({
            value,
            label: t(`priceRequests.list.statuses.${value}`),
          }))}
          withPeriod={false}
          showClear={items.length > 0}
          hasFilters={filtered}
          onClear={clear}
        />
        <PagedListBody
          query={requests}
          filtered={filtered}
          onClearFilters={clear}
          onPageChange={(page) => {
            update({ page });
          }}
          errorTitle={t('priceRequests.list.error')}
          empty={{
            icon: FileQuestion,
            title: t('priceRequests.list.empty.title'),
            description: t('priceRequests.list.empty.description'),
            action: canEdit ? newButton('secondary') : undefined,
          }}
        >
          <PriceRequestTable rows={items} isLoading={requests.isPending} />
        </PagedListBody>
      </Card>
    </>
  );
}
