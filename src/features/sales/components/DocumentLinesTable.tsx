import { useTranslation } from 'react-i18next';
import { useMoney } from '@/shared/hooks/useMoney';
import { formatPercent } from '@/shared/lib/format/percent';
import { formatQuantityWithUnit } from '@/shared/lib/format/quantity';
import type { QuoteLine } from '../api/types';
import { vatContext } from '@/shared/lib/vat-context';

/** Lignes d'un document de vente en lecture : tableau sur ordinateur, cartes sur mobile. */
export function DocumentLinesTable({ lines, showVat }: { lines: readonly QuoteLine[]; showVat: boolean }) {
  const { t } = useTranslation('sales');
  const money = useMoney();
  const context = vatContext(showVat);
  const discountLabel = (line: QuoteLine) => {
    if (!line.discountType || line.discountValue == null) return '—';
    return line.discountType === 'PERCENT'
      ? formatPercent(line.discountValue)
      : money.format(line.discountValue);
  };
  const quantity = (line: QuoteLine) =>
    line.unitLabel
      ? formatQuantityWithUnit(line.quantity, line.unitLabel)
      : String(line.quantity).replace('.', ',');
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
                t('detail.lines.summary', { quantity: quantity(line), price: money.format(line.unitPrice) }),
                line.discountType ? t('detail.lines.discountValue', { value: discountLabel(line) }) : null,
                showVat ? t('detail.lines.vatValue', { value: formatPercent(line.vatRate) }) : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">{t('detail.lines.caption')}</caption>
          <thead>
            <tr className="border-b border-border-subtle text-left">
              <th scope="col" className={th}>
                {t('detail.lines.description')}
              </th>
              <th scope="col" className={`${th} text-right`}>
                {t('detail.lines.quantity')}
              </th>
              <th scope="col" className={`${th} text-right`}>
                {t('detail.lines.unitPrice', { context })}
              </th>
              <th scope="col" className={`${th} text-right`}>
                {t('detail.lines.discount')}
              </th>
              {showVat && (
                <th scope="col" className={`${th} text-right`}>
                  {t('detail.lines.vat')}
                </th>
              )}
              <th scope="col" className={`${th} text-right`}>
                {t('detail.lines.total', { context })}
              </th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line) => (
              <tr key={line.id} className="border-b border-border-subtle last:border-b-0">
                <td className={`${td} text-text`}>
                  <span className="font-medium">{line.description}</span>
                  {!line.productId && (
                    <span className="block text-xs text-text-secondary">{t('detail.lines.free')}</span>
                  )}
                </td>
                <td className={`${td} text-right whitespace-nowrap tabular-nums`}>{quantity(line)}</td>
                <td className={`${td} text-right whitespace-nowrap tabular-nums`}>
                  {money.format(line.unitPrice)}
                </td>
                <td className={`${td} text-right whitespace-nowrap text-text-secondary tabular-nums`}>
                  {discountLabel(line)}
                </td>
                {showVat && (
                  <td className={`${td} text-right whitespace-nowrap tabular-nums`}>
                    {formatPercent(line.vatRate)}
                  </td>
                )}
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
