import { useTranslation } from 'react-i18next';
import { useMoney } from '@/shared/hooks/useMoney';
import { formatQuantityWithUnit } from '@/shared/lib/format/quantity';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import type { ComparisonSupplier, PriceRequestComparison } from '../api/types';
import { vatContext } from '@/shared/lib/vat-context';
import { useCurrentUser } from '@/shared/auth/session';

interface ComparisonByProductProps {
  comparison: PriceRequestComparison;
  /** Une colonne par fournisseur qui a chiffré au moins un produit. */
  suppliers: readonly ComparisonSupplier[];
  canOrder: boolean;
  disabled: boolean;
  /** « Commander au meilleur prix » : un bon de commande par fournisseur retenu. */
  onOrderBestPerLine: () => void;
}

/** Prix unitaire de chaque fournisseur, produit par produit, et commande au meilleur prix de chaque ligne. */
export function ComparisonByProduct({
  comparison,
  suppliers,
  canOrder,
  disabled,
  onOrderBestPerLine,
}: ComparisonByProductProps) {
  const { t } = useTranslation('purchases');
  const money = useMoney();
  const { company } = useCurrentUser();
  const { bestPerLine } = comparison;
  return (
    <Card className="overflow-hidden">
      <h2 className="border-b border-border-subtle px-4 py-3 text-md font-semibold text-text md:px-6">
        {t('comparison.byProduct')}
      </h2>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="sr-only">
            {t('comparison.byProductCaption', { context: vatContext(company.vatSubject) })}
          </caption>
          <thead>
            <tr className="border-b border-border-subtle text-left text-xs text-text-secondary">
              <th scope="col" className="px-4 py-2 font-medium md:px-6">
                {t('comparison.product')}
              </th>
              {suppliers.map((supplier) => (
                <th key={supplier.supplierId} scope="col" className="px-4 py-2 text-right font-medium">
                  {supplier.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {comparison.lines.map((line) => (
              <tr key={line.lineId}>
                <th scope="row" className="px-4 py-3 text-left font-normal md:px-6">
                  <span className="flex flex-col">
                    <span className="font-semibold text-text">{line.product.name}</span>
                    <span className="text-xs text-text-secondary tabular-nums">
                      {formatQuantityWithUnit(line.quantity, line.product.unit)}
                    </span>
                  </span>
                </th>
                {suppliers.map((supplier) => {
                  const offer = line.offers.find((item) => item.supplierId === supplier.supplierId);
                  return (
                    <td key={supplier.supplierId} className="px-4 py-3 text-right tabular-nums">
                      {offer ? (
                        <span className="flex flex-col items-end gap-1">
                          <span className={offer.isBest ? 'font-bold text-text' : 'text-text'}>
                            {money.format(offer.unitPrice)}
                          </span>
                          {offer.isBest && (
                            <span className="rounded-pill bg-success-bg px-1.5 text-xs font-semibold text-success-fg">
                              {t('comparison.bestPrice')}
                            </span>
                          )}
                        </span>
                      ) : (
                        <span className="text-text-secondary">{t('comparison.noOffer')}</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {bestPerLine.allocations.length > 1 && (
        <div className="flex flex-col gap-3 border-t border-border-subtle p-4 md:flex-row md:items-center md:justify-between md:px-6">
          <div className="flex flex-col gap-0.5">
            <span className="font-semibold text-text">
              {t('comparison.bestPerLine', { amount: money.format(bestPerLine.total) })}
            </span>
            <span className="text-sm text-text-secondary">
              {t('comparison.bestPerLineHint', { count: bestPerLine.allocations.length })}
              {bestPerLine.missingLineIds.length > 0 &&
                ` ${t('comparison.missing', { count: bestPerLine.missingLineIds.length })}`}
            </span>
          </div>
          {canOrder && (
            <Button disabled={disabled} onClick={onOrderBestPerLine}>
              {t('comparison.orderBestPerLine')}
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}
