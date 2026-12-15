import { useTranslation } from 'react-i18next';
import { useMoney } from '@/shared/hooks/useMoney';
import { formatQuantityWithUnit } from '@/shared/lib/format/quantity';
import type { SalesOrderLine } from '../api/types';
import { vatContext } from '@/shared/lib/vat-context';

/**
 * Lignes d'une commande : commandé, livré, reste à livrer et montant (null pour le magasinier → « — »).
 * `showVat` : commande avec TVA (prix « HT ») ou non.
 */
export function OrderLinesTable({ lines, showVat }: { lines: readonly SalesOrderLine[]; showVat: boolean }) {
  const { t } = useTranslation('sales');
  const money = useMoney();
  const context = vatContext(showVat);
  const qty = (line: SalesOrderLine, value: number) =>
    line.unitLabel ? formatQuantityWithUnit(value, line.unitLabel) : String(value).replace('.', ',');
  const th = 'h-11 px-3 text-xs font-semibold whitespace-nowrap text-text-secondary first:pl-5 last:pr-5';
  const td = 'px-3 py-3 align-top first:pl-5 last:pr-5';

  return (
    <>
      <ul className="divide-y divide-border-subtle md:hidden">
        {lines.map((line) => (
          <li key={line.id} className="flex flex-col gap-1 px-4 py-3">
            <div className="flex items-start justify-between gap-3">
              <span className="font-semibold text-text">{line.description}</span>
              <span className="shrink-0 font-semibold text-text tabular-nums">
                {money.format(line.lineSubtotal)}
              </span>
            </div>
            <span className="text-sm text-text-secondary tabular-nums">
              {[
                `${t('order.lines.ordered')} ${qty(line, line.quantity)}`,
                `${t('order.lines.delivered')} ${qty(line, line.deliveredQuantity)}`,
                `${t('order.lines.remaining')} ${qty(line, line.remainingQuantity)}`,
              ].join(' · ')}
            </span>
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">{t('order.lines.caption')}</caption>
          <thead>
            <tr className="border-b border-border-subtle text-left">
              <th scope="col" className={th}>
                {t('detail.lines.description')}
              </th>
              <th scope="col" className={`${th} text-right`}>
                {t('order.lines.ordered')}
              </th>
              <th scope="col" className={`${th} text-right`}>
                {t('order.lines.delivered')}
              </th>
              <th scope="col" className={`${th} text-right`}>
                {t('order.lines.remaining')}
              </th>
              <th scope="col" className={`${th} text-right`}>
                {t('detail.lines.unitPrice', { context })}
              </th>
              <th scope="col" className={`${th} text-right`}>
                {t('detail.lines.total', { context })}
              </th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line) => (
              <tr key={line.id} className="border-b border-border-subtle last:border-b-0">
                <td className={`${td} font-medium text-text`}>{line.description}</td>
                <td className={`${td} text-right whitespace-nowrap tabular-nums`}>
                  {qty(line, line.quantity)}
                </td>
                <td className={`${td} text-right whitespace-nowrap tabular-nums`}>
                  {qty(line, line.deliveredQuantity)}
                </td>
                <td className={`${td} text-right font-semibold whitespace-nowrap tabular-nums`}>
                  {qty(line, line.remainingQuantity)}
                </td>
                <td className={`${td} text-right whitespace-nowrap tabular-nums`}>
                  {money.format(line.unitPrice)}
                </td>
                <td className={`${td} text-right font-semibold whitespace-nowrap tabular-nums`}>
                  {money.format(line.lineSubtotal)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
