import { Ban } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { useMoney } from '@/shared/hooks/useMoney';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { formatDate } from '@/shared/lib/format/date';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { notify } from '@/shared/ui/toast';
import { useCancelPayment } from '../api/mutations';
import type { Invoice, Payment } from '../api/types';

/**
 * Déjà payé, reste à payer (valeurs de l'API) et paiements de la facture. Bouton « Annuler » sur chaque paiement
 * actif : administrateur seulement, motif obligatoire.
 */
export function InvoicePayments({ invoice }: { invoice: Invoice }) {
  const { t } = useTranslation('sales');
  const { t: tc } = useTranslation();
  const money = useMoney();
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const { role } = useCurrentUser();
  const canCancel = can(role, 'payments.cancel');
  const cancel = useCancelPayment();
  const [target, setTarget] = useState<Payment | null>(null);
  const row = 'flex items-baseline justify-between gap-4 text-md';

  return (
    <Card className="flex flex-col gap-4 p-4 md:p-5">
      <h2 className="text-base font-semibold text-text">{t('invoices.detail.balance.title')}</h2>
      <dl className="flex flex-col gap-2">
        <div className={row}>
          <dt className="text-text-secondary">{t('invoices.detail.balance.paid')}</dt>
          <dd className="text-text tabular-nums">{money.format(invoice.amountPaid)}</dd>
        </div>
        <div className={cn(row, 'border-t border-border-subtle pt-2')}>
          <dt className="font-semibold text-text">{t('invoices.detail.balance.due')}</dt>
          <dd className="text-xl font-bold text-text tabular-nums">{money.format(invoice.balanceDue)}</dd>
        </div>
      </dl>
      {invoice.payments.length === 0 ? (
        <p className="text-sm text-text-secondary">{t('invoices.detail.balance.none')}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border-subtle">
          {invoice.payments.map((payment) => (
            <li key={payment.id} className="flex items-start justify-between gap-3 py-2.5">
              <div className="flex min-w-0 flex-col gap-0.5">
                <span
                  className={cn(
                    'font-semibold tabular-nums',
                    payment.cancelledAt ? 'text-text-secondary line-through' : 'text-text',
                  )}
                >
                  {money.format(payment.amount)}
                </span>
                <span className="text-sm text-text-secondary">
                  {t('invoices.detail.balance.by', {
                    method: tc(`paymentMethods.${payment.method}`),
                    date: formatDate(payment.paymentDate),
                  })}
                </span>
                {payment.reference && (
                  <span className="text-xs text-text-secondary tabular-nums">
                    {t('invoices.detail.balance.reference', { reference: payment.reference })}
                  </span>
                )}
                {payment.cancelReason && (
                  <span className="text-xs text-text-secondary">{payment.cancelReason}</span>
                )}
              </div>
              {payment.cancelledAt ? (
                <StatusBadge status="paymentCancelled" />
              ) : (
                canCancel &&
                invoice.status !== 'CANCELLED' && (
                  // Libellé visible (le nom accessible le reprend en le précisant)
                  <Button
                    variant="secondary"
                    size="sm"
                    className="shrink-0 hover:text-danger-fg"
                    aria-label={t('invoices.actions.cancelPayment')}
                    disabled={!online}
                    onClick={() => {
                      cancel.reset();
                      setTarget(payment);
                    }}
                  >
                    <Ban aria-hidden className="size-4" strokeWidth={2} />
                    {t('invoices.actions.cancelPaymentShort')}
                  </Button>
                )
              )}
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        open={target !== null}
        onOpenChange={(next) => {
          if (!next) setTarget(null);
        }}
        title={
          target
            ? t('invoices.actions.confirm.cancelPaymentTitle', { amount: money.format(target.amount) })
            : ''
        }
        message={t('invoices.actions.confirm.cancelPaymentMessage')}
        confirmLabel={t('invoices.actions.confirm.cancelPaymentConfirm')}
        tone="danger"
        requireReason
        pending={cancel.isPending}
        error={cancel.error ? getErrorMessage(cancel.error) : null}
        onConfirm={(reason) => {
          if (!target) return;
          cancel.mutate(
            { paymentId: target.id, reason },
            {
              onSuccess: () => {
                notify.success(t('invoices.actions.paymentCancelled'));
                setTarget(null);
              },
            },
          );
        }}
      />
    </Card>
  );
}
