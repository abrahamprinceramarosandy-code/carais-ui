import { useTranslation } from 'react-i18next';
import { useMoney } from '@/shared/hooks/useMoney';
import { cn } from '@/shared/lib/cn';
import { Card } from '@/shared/ui/Card';
import type { StatusKey } from '@/shared/ui/status/status-map';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import type { CreditStatus, CustomerDetail } from '../api/types';

const CREDIT_STATUS: Record<Exclude<CreditStatus, 'NONE'>, { badge: StatusKey; bar: string }> = {
  OK: { badge: 'creditOk', bar: 'bg-success' },
  NEAR: { badge: 'creditNear', bar: 'bg-warning' },
  OVER: { badge: 'creditOver', bar: 'bg-danger' },
};

function Amount({ label, value, tone }: { label: string; value: string; tone?: 'danger' }) {
  return (
    <Card className="flex flex-col gap-2 p-4 md:p-5">
      <p className="text-sm text-text-secondary">{label}</p>
      <p
        className={cn(
          'text-xl font-bold tabular-nums md:text-2xl',
          tone === 'danger' ? 'text-danger-fg' : 'text-text',
        )}
      >
        {value}
      </p>
    </Card>
  );
}

export function CustomerBalanceCards({ customer }: { customer: CustomerDetail }) {
  const { t } = useTranslation('customers');
  const money = useMoney();
  const { balance, overdueAmount, creditLimit, creditStatus } = customer;
  const credit = creditStatus === 'NONE' || creditLimit == null ? null : CREDIT_STATUS[creditStatus];
  // Largeur de la jauge uniquement (affichage) ; le statut vient de l'API
  const usage = creditLimit ? Math.min(100, Math.round((balance * 100) / creditLimit)) : 0;

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
      <Amount label={t('detail.balance')} value={money.format(balance)} />
      <Amount
        label={t('detail.overdue')}
        value={money.format(overdueAmount)}
        tone={overdueAmount > 0 ? 'danger' : undefined}
      />
      <Card className="col-span-2 flex flex-col gap-3 p-4 md:col-span-1 md:p-5">
        {/* flex-wrap : sur tablette la carte est étroite, le badge passe sous le libellé au lieu de déborder */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-text-secondary">{t('detail.credit')}</p>
          {credit && <StatusBadge status={credit.badge} />}
        </div>
        {credit && creditLimit != null ? (
          <>
            <p className="text-sm font-semibold text-text tabular-nums">
              {t('detail.creditUsage', { balance: money.format(balance), limit: money.format(creditLimit) })}
            </p>
            <div aria-hidden className="h-2 overflow-hidden rounded-full bg-border-subtle">
              <div className={cn('h-full rounded-full', credit.bar)} style={{ width: `${usage}%` }} />
            </div>
          </>
        ) : (
          <p className="text-sm text-text-secondary">{t('detail.noCreditLimit')}</p>
        )}
      </Card>
    </div>
  );
}
