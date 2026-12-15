import { HandCoins } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { useUrlListState } from '@/shared/hooks/useUrlListState';
import { cn } from '@/shared/lib/cn';
import { BackLink } from '@/shared/ui/BackLink';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { ExportCsvButton } from '@/shared/ui/ExportCsvButton';
import { PageHeader } from '@/shared/ui/PageHeader';
import { PageTitle } from '@/shared/ui/PageTitle';
import {
  fetchCollectionCustomers,
  fetchOverdueInvoices,
  useCollectionCustomers,
  useOverdueInvoices,
} from '../api/queries';
import { AgendaCard } from '../components/AgendaCard';
import { CollectionCustomerList } from '../components/CollectionCustomerList';
import { CollectionSummaryCard } from '../components/CollectionSummaryCard';
import { CustomerCollectionPanel } from '../components/CustomerCollectionPanel';
import type { OpenInvoice } from '../api/types';
import {
  type CollectionListState,
  type CollectionTab,
  isInvoiceTab,
  parseCollectionParams,
  serializeCollectionParams,
  toCollectionQuery,
  toInvoiceQuery,
} from '../hooks/collection-list-params';
import { useCollectionCsv } from '../hooks/useCollectionCsv';

const codec = { parse: parseCollectionParams, serialize: serializeCollectionParams };

const EXPORT_FILE: Record<CollectionTab, string> = {
  invoices: 'factures-en-retard',
  upcoming: 'factures-a-venir',
  unpaid: 'factures-impayees',
  overdue: 'a-encaisser-clients',
  all: 'a-encaisser-clients',
};

/** Export de la vue affichée : factures en retard, ou clients (mêmes requêtes que la liste, partagées par le cache). */
function CollectionExport({ state }: { state: CollectionListState }) {
  const { role } = useCurrentUser();
  const byInvoice = isInvoiceTab(state.tab);
  const csv = useCollectionCsv(role === 'ADMIN' || role === 'MANAGER');
  const invoiceQuery = toInvoiceQuery(state);
  const customerQuery = toCollectionQuery(state);
  const invoices = useOverdueInvoices(invoiceQuery, byInvoice);
  const customers = useCollectionCustomers(customerQuery, !byInvoice);

  return byInvoice ? (
    <ExportCsvButton
      fileName={EXPORT_FILE[state.tab]}
      columns={csv.invoices}
      fetchPage={(page, pageSize) => fetchOverdueInvoices({ ...invoiceQuery, page, pageSize })}
      disabled={!invoices.data?.total}
    />
  ) : (
    <ExportCsvButton
      fileName={EXPORT_FILE[state.tab]}
      columns={csv.customers}
      fetchPage={(page, pageSize) => fetchCollectionCustomers({ ...customerQuery, page, pageSize })}
      disabled={!customers.data?.total}
    />
  );
}

/**
 * « À encaisser ». Le client choisi (?client=) s'ouvre dans le panneau de
 * droite sur grand écran ; sur téléphone et tablette, le panneau remplace la liste.
 */
export default function CollectionPage() {
  const { t } = useTranslation('collections');
  const online = useOnlineStatus();
  const { role } = useCurrentUser();
  const { state, update } = useUrlListState(codec);
  const href = (patch: Partial<CollectionListState>) => {
    const query = serializeCollectionParams({ ...state, ...patch }).toString();
    return query ? `/a-encaisser?${query}` : '/a-encaisser';
  };
  const clientHref = (customerId: string) => href({ client: customerId, invoice: '' });
  const invoiceHref = (invoice: OpenInvoice) => href({ client: invoice.customer.id, invoice: invoice.id });
  const open = state.client !== '';
  const exportButton = <CollectionExport state={state} />;

  return (
    <>
      <PageTitle title={t('title')} />
      <PageHeader
        title={t('title')}
        description={t('description')}
        actions={
          <>
            {exportButton}
            {can(role, 'payments.edit') && (
              <ButtonLink to="/ventes/encaisser" disabled={!online}>
                <HandCoins aria-hidden className="size-4.5" strokeWidth={2} />
                {t('pay')}
              </ButtonLink>
            )}
          </>
        }
      />
      <div className="flex flex-col gap-5">
        <div className={cn(open && 'hidden xl:block')}>
          <CollectionSummaryCard />
        </div>
        <div className={cn('grid gap-5', open && 'xl:grid-cols-5 xl:items-start')}>
          <div className={cn('flex min-w-0 flex-col gap-5', open && 'hidden xl:col-span-3 xl:flex')}>
            <AgendaCard clientHref={clientHref} />
            <CollectionCustomerList
              state={state}
              update={update}
              clientHref={clientHref}
              invoiceHref={invoiceHref}
              compact={open}
            />
          </div>
          {open && (
            <div className="flex min-w-0 flex-col gap-3 xl:sticky xl:top-6 xl:col-span-2">
              <div className="xl:hidden">
                <BackLink to={href({ client: '', invoice: '' })} label={t('panel.back')} />
              </div>
              <CustomerCollectionPanel
                key={`${state.client}:${state.invoice}`}
                customerId={state.client}
                invoiceId={state.invoice}
                closeHref={href({ client: '', invoice: '' })}
              />
            </div>
          )}
        </div>
      </div>
    </>
  );
}
