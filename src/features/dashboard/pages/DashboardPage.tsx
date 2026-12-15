import { HandCoins, LayoutGrid, Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { can } from '@/shared/auth/permissions';
import { homePathFor } from '@/shared/auth/redirect';
import { useCurrentUser } from '@/shared/auth/session';
import { useMoney } from '@/shared/hooks/useMoney';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { useUrlListState } from '@/shared/hooks/useUrlListState';
import { cn } from '@/shared/lib/cn';
import { formatLongDate, todayIsoDate } from '@/shared/lib/format/date';
import { formatQuantityWithUnit } from '@/shared/lib/format/quantity';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { Card } from '@/shared/ui/Card';
import { ErrorState } from '@/shared/ui/ErrorState';
import { KpiCardSkeleton } from '@/shared/ui/KpiCard';
import { PageTitle } from '@/shared/ui/PageTitle';
import { useDashboard, useTopCustomers, useTopProducts } from '../api/queries';
import { AlertsCard } from '../components/AlertsCard';
import { DashboardKpis } from '../components/DashboardKpis';
import { KpiChooserDialog } from '../components/KpiChooserDialog';
import { PeriodPicker } from '../components/PeriodPicker';
import { RankingCard } from '../components/RankingCard';
import { SalesChart } from '../components/SalesChart';
import { SalesRepsCard } from '../components/SalesRepsCard';
import { TodoCard } from '../components/TodoCard';
import { useKpiChoices } from '../hooks/useKpiChoices';
import { kpiAccess } from '../lib/kpi-access';
import { availableKpis, isKpiVisible } from '../lib/kpi-cards';
import { chartRange, parsePeriodParams, periodRange, serializePeriodParams } from '../lib/period';

// La période n'a pas de pagination : `page` ne sert qu'au contrat de useUrlListState
const codec = {
  parse: (params: URLSearchParams) => ({ ...parsePeriodParams(params), page: 1 }),
  serialize: serializePeriodParams,
};

/**
 * Accueil : l'argent d'abord. Période dans l'URL (?periode=), indicateurs
 * cliquables (choisis par la personne : « Choisir les indicateurs »), à faire aujourd'hui, alertes, ventes sur 12 mois, meilleurs clients et produits. Le commercial ne voit
 * que ses chiffres (filtrés par l'API) ; le magasinier n'a pas de dashboard.
 */
export default function DashboardPage() {
  const { t } = useTranslation('dashboard');
  const { t: tc } = useTranslation();
  const user = useCurrentUser();
  const { role } = user;
  const money = useMoney();
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const { state, update } = useUrlListState(codec);
  const today = todayIsoDate();
  const range = periodRange(state, today);
  const allowed = can(role, 'dashboard.view');
  const dashboard = useDashboard(range);
  const withSales = dashboard.data?.sales != null;
  const topCustomers = useTopCustomers(range, withSales);
  const topProducts = useTopProducts(range, withSales);
  const kpiChoices = useKpiChoices(user.id);
  const [choosing, setChoosing] = useState(false);

  // Le magasinier n'a pas de dashboard (cahier §2.1) : il arrive sur le stock
  if (!allowed) return <Navigate to={homePathFor(role)} replace />;

  const firstName = user.fullName.trim().split(/\s+/)[0] ?? user.fullName;
  const data = dashboard.data;

  const available = data ? availableKpis(kpiAccess(data, role, user.company.vatSubject)) : [];
  const visible = available.filter((id) => isKpiVisible(id, kpiChoices.choices));
  const openChooser = () => {
    setChoosing(true);
  };

  let kpis;
  if (data && visible.length === 0) {
    kpis = (
      <Card className="flex flex-col items-start gap-3 p-4 md:flex-row md:items-center md:justify-between md:p-5">
        <p className="text-sm text-text-secondary">{t('kpiChooser.empty')}</p>
        <Button variant="secondary" onClick={openChooser}>
          {t('kpiChooser.emptyAction')}
        </Button>
      </Card>
    );
  } else if (data) {
    kpis = (
      <div className={cn('transition-opacity', dashboard.isPlaceholderData && 'opacity-60')}>
        <DashboardKpis data={data} period={state.period} range={range} visible={visible} />
      </div>
    );
  } else if (dashboard.isError) {
    kpis = (
      <Card>
        <ErrorState
          title={t('error.title')}
          message={getErrorMessage(dashboard.error)}
          onRetry={() => void dashboard.refetch()}
          retrying={dashboard.isRefetching}
        />
      </Card>
    );
  } else {
    kpis = (
      <div aria-busy className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <KpiCardSkeleton className="col-span-2 md:col-span-1" />
        <KpiCardSkeleton />
        <KpiCardSkeleton />
        <KpiCardSkeleton className="hidden md:flex" />
      </div>
    );
  }

  return (
    <>
      <PageTitle title={tc('nav.home')} />
      <header className="mb-5 flex flex-col gap-4 md:mb-6 md:flex-row md:items-end md:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-sm text-text-secondary">{formatLongDate(today)}</p>
          <h1 className="text-2xl font-bold tracking-tight text-text md:text-title">
            {t('greeting', { name: firstName })}
          </h1>
        </div>
        {/* Téléphone : création par le bouton « + » de la barre basse */}
        <div className="hidden shrink-0 flex-wrap gap-2 md:flex">
          {can(role, 'payments.edit') && (
            <ButtonLink to="/ventes/encaisser" variant="secondary" disabled={!online}>
              <HandCoins aria-hidden className="size-4.5" strokeWidth={2} />
              {t('actions.pay')}
            </ButtonLink>
          )}
          {can(role, 'sales.edit') && (
            <ButtonLink to="/ventes/factures/nouvelle" disabled={!online}>
              <Plus aria-hidden className="size-4.5" strokeWidth={2} />
              {t('actions.newSale')}
            </ButtonLink>
          )}
        </div>
      </header>
      <div className="flex flex-col gap-5 md:gap-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <PeriodPicker
            state={state}
            onChange={(next) => {
              update(next, { replace: true });
            }}
          />
          {data && available.length > 0 && (
            <Button variant="ghost" className="self-start" aria-haspopup="dialog" onClick={openChooser}>
              <LayoutGrid aria-hidden className="size-4.5" strokeWidth={1.8} />
              {t('kpiChooser.open')}
            </Button>
          )}
        </div>
        {kpis}
        <KpiChooserDialog
          open={choosing}
          onOpenChange={setChoosing}
          available={available}
          choices={kpiChoices.choices}
          onToggle={kpiChoices.setVisible}
          onReset={kpiChoices.reset}
        />
        {data && (
          <div className="grid gap-5 md:gap-6 xl:grid-cols-5 xl:items-start">
            <div className="flex min-w-0 flex-col gap-5 md:gap-6 xl:col-span-3">
              <TodoCard withStock={data.stock != null} />
              <AlertsCard data={data} />
            </div>
            <div className="flex min-w-0 flex-col gap-5 md:gap-6 xl:col-span-2">
              {withSales && <SalesChart range={chartRange(today)} />}
              {withSales && (
                <RankingCard
                  title={t('top.customers')}
                  rows={topCustomers.data?.map((row) => ({
                    id: row.customer.id,
                    name: row.customer.name,
                    to: `/clients/${row.customer.id}`,
                    value: money.format(row.revenue),
                    detail: t('top.invoices', { count: row.invoiceCount }),
                  }))}
                  isPending={topCustomers.isPending}
                  isError={topCustomers.isError}
                  isPlaceholder={topCustomers.isPlaceholderData}
                  errorMessage={t('top.error')}
                  onRetry={() => void topCustomers.refetch()}
                />
              )}
              {withSales && (
                <RankingCard
                  title={t('top.products')}
                  rows={topProducts.data?.map((row) => ({
                    id: row.product.id,
                    name: row.product.name,
                    to: `/stock/produits/${row.product.id}`,
                    value: money.format(row.revenue),
                    detail: t('top.quantity', {
                      quantity: row.product.unit
                        ? formatQuantityWithUnit(row.quantity, row.product.unit)
                        : String(row.quantity),
                    }),
                  }))}
                  isPending={topProducts.isPending}
                  isError={topProducts.isError}
                  isPlaceholder={topProducts.isPlaceholderData}
                  errorMessage={t('top.error')}
                  onRetry={() => void topProducts.refetch()}
                />
              )}
              {withSales && (role === 'ADMIN' || role === 'MANAGER') && <SalesRepsCard range={range} />}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
