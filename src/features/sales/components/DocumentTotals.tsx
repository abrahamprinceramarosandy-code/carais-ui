import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/shared/auth/session';
import { useMoney } from '@/shared/hooks/useMoney';
import { amountInWords } from '@/shared/lib/format/amount-words';
import { formatPercent } from '@/shared/lib/format/percent';
import { vatContext } from '@/shared/lib/vat-context';
import { Card } from '@/shared/ui/Card';
import type { DiscountType } from '../api/types';

interface DocumentTotalsProps {
  subtotal: number;
  discountAmount: number;
  discountType?: DiscountType | null;
  discountValue?: number | null;
  /** null : TVA inconnue tant que le document n'est pas enregistré. */
  vatAmount: number | null;
  total: number | null;
  /** false : entreprise non assujettie, la TVA est « non applicable ». */
  vatApplicable: boolean;
  /** Aperçu pendant la saisie (les montants définitifs viennent de l'API). */
  preview?: boolean;
  className?: string;
  children?: ReactNode;
}

/** Pied du document : sous-total, remise, TVA, total TTC et montant en lettres. */
export function DocumentTotals({
  subtotal,
  discountAmount,
  discountType,
  discountValue,
  vatAmount,
  total,
  vatApplicable,
  preview = false,
  className,
  children,
}: DocumentTotalsProps) {
  const { t } = useTranslation('sales');
  const money = useMoney();
  const { company } = useCurrentUser();
  const row = 'flex items-baseline justify-between gap-4 text-md';
  // Sans TVA : « Sous-total » et « Total », sans HT ni TTC
  const context = vatContext(vatApplicable);

  return (
    <Card className={className}>
      <div className="flex flex-col gap-3 p-4 md:p-5">
        <h2 className="sr-only">{t('totals.title')}</h2>
        <dl className="flex flex-col gap-2.5">
          <div className={row}>
            <dt className="text-text-secondary">{t('totals.subtotal', { context })}</dt>
            <dd className="text-text tabular-nums">{money.format(subtotal)}</dd>
          </div>
          {discountAmount > 0 && (
            <div className={row}>
              <dt className="text-text-secondary">
                {discountType === 'PERCENT' && discountValue != null
                  ? t('totals.discountPercent', { value: formatPercent(discountValue) })
                  : t('totals.discount')}
              </dt>
              <dd className="text-text tabular-nums">
                {t('totals.discountAmount', { amount: money.format(discountAmount) })}
              </dd>
            </div>
          )}
          <div className={row}>
            <dt className="text-text-secondary">{t('totals.vat')}</dt>
            <dd className="text-text tabular-nums">
              {!vatApplicable && (vatAmount ?? 0) === 0
                ? t('totals.vatNotApplicable')
                : vatAmount === null
                  ? t('totals.vatPending')
                  : money.format(vatAmount)}
            </dd>
          </div>
        </dl>
        <div className="flex items-baseline justify-between gap-4 border-t border-border-subtle pt-3">
          <span className="text-base font-semibold text-text">{t('totals.total', { context })}</span>
          <span className="text-2xl font-bold text-text tabular-nums">
            {total === null ? '—' : money.format(total)}
          </span>
        </div>
        {total !== null && (
          <p className="text-sm text-text-secondary">
            {t('totals.inWords', { words: amountInWords(total, company.currencyDecimals) })}
          </p>
        )}
        {preview && <p className="text-xs text-text-secondary">{t('totals.preview')}</p>}
      </div>
      {children && (
        <div className="flex flex-col gap-2 border-t border-border-subtle p-4 md:p-5">{children}</div>
      )}
    </Card>
  );
}
