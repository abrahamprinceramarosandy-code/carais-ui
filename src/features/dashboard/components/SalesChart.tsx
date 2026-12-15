import { useTranslation } from 'react-i18next';
import { useMoney } from '@/shared/hooks/useMoney';
import { cn } from '@/shared/lib/cn';
import { formatMonth } from '@/shared/lib/format/date';
import { Card } from '@/shared/ui/Card';
import { Skeleton } from '@/shared/ui/Skeleton';
import { useSalesChart } from '../api/queries';
import { hasComparison, monthBars, niceCeiling } from '../lib/chart';
import type { DateRange } from '../lib/period';
import { RetryLine } from './RetryLine';
import { vatContext } from '@/shared/lib/vat-context';
import { useCurrentUser } from '@/shared/auth/session';

/** Hauteur d'une barre en % de l'axe ; une vente minuscule reste visible. */
const percent = (value: number, top: number) => (value > 0 ? Math.max(2, (value * 100) / top) : 0);

/**
 * Chiffre d'affaires HT mensuel sur 12 mois, comparé au même mois de l'année précédente.
 * Barres de l'année en bleu nuit, année précédente en gris ; valeur écrite sur le
 * dernier mois, détail au survol, toutes les valeurs dans un tableau dépliable.
 */
export function SalesChart({ range }: { range: DateRange }) {
  const { t } = useTranslation('dashboard');
  const money = useMoney();
  const { company } = useCurrentUser();
  // Entreprise non assujettie : « Chiffre d'affaires », sans la mention « HT »
  const context = vatContext(company.vatSubject);
  const chart = useSalesChart(range, true);
  const bars = monthBars(chart.data?.points ?? []);
  const compare = hasComparison(bars);
  const top = niceCeiling(Math.max(0, ...bars.map((bar) => Math.max(bar.revenue, bar.previous ?? 0))));
  const empty = bars.every((bar) => bar.revenue === 0) && !compare;
  const ticks = [top, top / 2, 0];

  let body;
  if (chart.isPending) {
    body = <Skeleton aria-busy className="h-56 w-full" />;
  } else if (chart.isError) {
    body = null;
  } else if (empty) {
    body = <p className="text-sm text-text-secondary">{t('chart.empty')}</p>;
  } else {
    body = (
      <figure className="flex flex-col gap-3">
        {compare && (
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-secondary">
            <li className="flex items-center gap-1.5">
              <span aria-hidden className="size-2.5 rounded-sm bg-ink" />
              {t('chart.current')}
            </li>
            <li className="flex items-center gap-1.5">
              <span aria-hidden className="size-2.5 rounded-sm bg-border-strong" />
              {t('chart.previous')}
            </li>
          </ul>
        )}
        <div aria-hidden className="flex gap-2">
          {/* Graduations : haut arrondi, moitié, zéro */}
          <div className="flex h-44 flex-col justify-between pb-0 text-right text-xs text-text-tertiary tabular-nums">
            {ticks.map((tick) => (
              <span key={tick} className="-my-2 leading-4">
                {money.compact(Math.round(tick))}
              </span>
            ))}
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="relative flex h-44 items-end">
              {ticks.map((tick, index) => (
                <span
                  key={tick}
                  className="absolute inset-x-0 h-px bg-border-subtle"
                  style={{ top: `${String(index * 50)}%` }}
                />
              ))}
              {bars.map((bar, index) => {
                const last = index === bars.length - 1;
                // Bulle alignée sur le bord pour les premiers et derniers mois (jamais coupée)
                const align = index < 3 ? 'left-0' : index > 8 ? 'right-0' : 'left-1/2 -translate-x-1/2';
                return (
                  <div
                    key={bar.date}
                    className="group relative flex h-full flex-1 items-end justify-center gap-0.5"
                  >
                    {compare && (
                      <span
                        className="w-full max-w-3 rounded-t-sm bg-border-strong"
                        style={{ height: `${String(percent(bar.previous ?? 0, top))}%` }}
                      />
                    )}
                    <span
                      className={cn(
                        'relative w-full rounded-t-sm bg-ink transition-opacity group-hover:opacity-80',
                        compare ? 'max-w-3' : 'max-w-6',
                      )}
                      style={{ height: `${String(percent(bar.revenue, top))}%` }}
                    >
                      {last && bar.revenue > 0 && (
                        // Aligné à droite sur la barre : l'étiquette du dernier mois ne sort jamais de la carte
                        <span className="absolute right-0 bottom-full mb-1 text-xs font-bold whitespace-nowrap text-text">
                          {money.compact(bar.revenue)}
                        </span>
                      )}
                    </span>
                    <span
                      className={cn(
                        'pointer-events-none absolute bottom-full z-10 mb-2 hidden w-max flex-col gap-0.5 rounded-control border border-border bg-surface px-3 py-2 text-left shadow-overlay group-hover:flex',
                        align,
                      )}
                    >
                      <span className="text-xs text-text-secondary">{formatMonth(bar.date, 'long')}</span>
                      <span className="text-sm font-bold text-text tabular-nums">
                        {money.format(bar.revenue)}
                      </span>
                      {compare && (
                        <span className="text-xs text-text-secondary tabular-nums">
                          {t('chart.previousValue', { amount: money.format(bar.previous ?? 0) })}
                        </span>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="flex">
              {bars.map((bar, index) => (
                <span
                  key={bar.date}
                  className={cn(
                    'flex w-0 flex-1 justify-center text-xs whitespace-nowrap',
                    index === bars.length - 1 ? 'font-semibold text-text' : 'text-text-tertiary',
                    // Un mois sur deux quand le graphique est étroit (téléphone, colonne de droite sur ordinateur)
                    (bars.length - 1 - index) % 2 === 1 && 'invisible md:visible xl:invisible',
                  )}
                >
                  {formatMonth(bar.date)}
                </span>
              ))}
            </div>
          </div>
        </div>
        <details className="text-sm">
          <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-text">
            {t('chart.showValues')}
          </summary>
          <table className="mt-2 w-full text-sm">
            <caption className="sr-only">{t('chart.caption', { context })}</caption>
            <thead>
              <tr className="border-b border-border-subtle text-xs text-text-secondary">
                <th scope="col" className="py-1.5 text-left font-semibold">
                  {t('chart.month')}
                </th>
                <th scope="col" className="py-1.5 text-right font-semibold">
                  {t('chart.current')}
                </th>
                {compare && (
                  <th scope="col" className="py-1.5 text-right font-semibold">
                    {t('chart.previous')}
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {bars.map((bar) => (
                <tr key={bar.date} className="border-b border-border-subtle last:border-b-0">
                  <th scope="row" className="py-1.5 text-left font-normal text-text">
                    {formatMonth(bar.date, 'long')}
                  </th>
                  <td className="py-1.5 text-right text-text tabular-nums">{money.format(bar.revenue)}</td>
                  {compare && (
                    <td className="py-1.5 text-right text-text-secondary tabular-nums">
                      {money.format(bar.previous ?? 0)}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </figure>
    );
  }

  return (
    <Card className="flex flex-col">
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-base font-semibold text-text">{t('chart.title')}</h2>
          <p className="text-sm text-text-secondary">{t('chart.subtitle', { context })}</p>
        </div>
        {body}
      </div>
      {chart.isError && <RetryLine message={t('chart.error')} onRetry={() => void chart.refetch()} />}
    </Card>
  );
}
