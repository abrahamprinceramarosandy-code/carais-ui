import { FileText, Plus, SearchX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { useUrlListState } from '@/shared/hooks/useUrlListState';
import { cn } from '@/shared/lib/cn';
import { LIST_PAGE_SIZE } from '@/shared/lib/url-list';
import { useSalesReps } from '@/shared/reference/queries';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { Card } from '@/shared/ui/Card';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { ExportCsvButton } from '@/shared/ui/ExportCsvButton';
import { PageTitle } from '@/shared/ui/PageTitle';
import { Pagination } from '@/shared/ui/Pagination';
import { fetchQuotes, useQuotes } from '../api/queries';
import { QuoteFilters } from '../components/QuoteFilters';
import { QuoteTable } from '../components/QuoteTable';
import { SalesHeader } from '../components/SalesHeader';
import { useSalesCsv } from '../hooks/useSalesCsv';
import {
  DEFAULT_QUOTE_STATE,
  hasQuoteFilters,
  parseQuoteParams,
  serializeQuoteParams,
  toQuoteQuery,
} from '../hooks/quote-list-params';
import { SelectionTotals } from '@/shared/ui/SelectionTotals';
import { useMoney } from '@/shared/hooks/useMoney';

const codec = { parse: parseQuoteParams, serialize: serializeQuoteParams };

export default function QuoteListPage() {
  const { t } = useTranslation('sales');
  const money = useMoney();
  const { t: tc } = useTranslation();
  const online = useOnlineStatus();
  const user = useCurrentUser();
  const getErrorMessage = useErrorMessage();
  const canEdit = can(user.role, 'sales.edit');
  const showSalesRep = user.role !== 'SALES';
  const { state, update } = useUrlListState(codec);
  const query = toQuoteQuery(state);
  const quotes = useQuotes(query);
  const csv = useSalesCsv();
  const exportButton = (
    <ExportCsvButton
      fileName="devis"
      columns={csv.quotes}
      fetchPage={(page, pageSize) => fetchQuotes({ ...query, page, pageSize })}
      disabled={!quotes.data?.total}
    />
  );
  const salesReps = useSalesReps(showSalesRep);
  const items = quotes.data?.items ?? [];
  const filtered = hasQuoteFilters(state);

  const newButton = canEdit ? (
    <ButtonLink to="/ventes/devis/nouveau" disabled={!online}>
      <Plus aria-hidden className="size-4.5" strokeWidth={2} />
      {t('list.new')}
    </ButtonLink>
  ) : null;

  let body;
  if (quotes.isError && !quotes.data) {
    body = (
      <ErrorState
        title={t('list.error')}
        message={getErrorMessage(quotes.error)}
        onRetry={() => void quotes.refetch()}
        retrying={quotes.isRefetching}
      />
    );
  } else if (!quotes.isPending && items.length === 0) {
    body = filtered ? (
      <EmptyState
        icon={SearchX}
        title={t('list.noResults.title')}
        description={t('list.noResults.description')}
        action={
          <Button
            variant="secondary"
            onClick={() => {
              update(DEFAULT_QUOTE_STATE);
            }}
          >
            {t('list.filters.clear')}
          </Button>
        }
      />
    ) : (
      <EmptyState
        icon={FileText}
        title={t('list.empty.title')}
        description={t('list.empty.description')}
        action={
          canEdit ? (
            <ButtonLink to="/ventes/devis/nouveau" variant="secondary" disabled={!online}>
              {t('list.empty.action')}
            </ButtonLink>
          ) : undefined
        }
      />
    );
  } else {
    body = (
      <div className={cn('transition-opacity', quotes.isPlaceholderData && 'opacity-60')}>
        <QuoteTable quotes={items} isLoading={quotes.isPending} />
        {quotes.data?.totals && (
          <SelectionTotals
            summary={t('list.totals', {
              count: quotes.data.totals.count,
              total: money.format(quotes.data.totals.total),
            })}
            hint={state.status ? tc('lists.totalsFiltered') : t('list.totalsHint')}
          />
        )}
        {quotes.data && (
          <Pagination
            page={quotes.data.page}
            pageSize={quotes.data.pageSize || LIST_PAGE_SIZE}
            total={quotes.data.total}
            onPageChange={(page) => {
              update({ page });
            }}
          />
        )}
      </div>
    );
  }

  return (
    <>
      <PageTitle title={t('list.title')} />
      <SalesHeader
        actions={
          <>
            {exportButton}
            {newButton}
          </>
        }
      />
      <Card className="overflow-hidden">
        <QuoteFilters
          state={state}
          update={update}
          salesReps={salesReps.data ?? []}
          showSalesRep={showSalesRep}
          showClear={items.length > 0}
          counts={quotes.data?.counts}
        />
        {body}
      </Card>
    </>
  );
}
