import { CircleAlert, Minus, Plus } from 'lucide-react';
import { useId } from 'react';
import type { UseFormRegister } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { formatQuantity, formatQuantityWithUnit } from '@/shared/lib/format/quantity';
import { quantityInputMode } from '@/shared/lib/quantity-input';
import { Button } from '@/shared/ui/Button';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { TextField } from '@/shared/ui/TextField';
import { receiptControl } from '../lib/purchase-status';
import { overRemainingError, type ReceiptFormValues, type ReceiptLineChoice } from '../schemas/receipt-schema';

/**
 * Ligne : produit et stock avant, quantité commandée, quantité reçue au pouce (− / +), contrôle. Au-delà du reste à
 * recevoir, l'erreur s'affiche dès la saisie sous la ligne (l'API refuserait la réception) et « + » s'arrête au reste.
 */
export function ReceiptRow({
  choice,
  index,
  stockBefore,
  received,
  error,
  register,
  allowDecimals,
  onStep,
}: {
  choice: ReceiptLineChoice;
  index: number;
  stockBefore: number | null;
  received: number | null;
  error?: string;
  register: UseFormRegister<ReceiptFormValues>;
  /** Unité entière (pièce, sac) : clavier sans virgule. */
  allowDecimals: boolean;
  onStep: (delta: number) => void;
}) {
  const { t } = useTranslation('purchases');
  const errorId = useId();
  const control = received === null ? null : receiptControl(choice.expected, received);
  // Erreur du formulaire (après envoi) ou dépassement du reste, signalé pendant la saisie
  const message = error ?? overRemainingError(t, choice, received) ?? undefined;
  return (
    <li
      className={cn(
        'grid grid-cols-2 items-center gap-3 px-4 py-3 md:grid-cols-12 md:px-5',
        message ? 'bg-danger-bg/40' : control && control.kind !== 'complete' && 'bg-warning-bg/40',
      )}
    >
      <div className="col-span-2 flex min-w-0 flex-col md:col-span-5">
        <span className="font-semibold text-text">{choice.name}</span>
        <span className="text-xs text-text-secondary tabular-nums">
          {stockBefore !== null &&
            t('receipts.form.stockBefore', { quantity: formatQuantityWithUnit(stockBefore, choice.unit) })}
          {choice.expected !== choice.ordered &&
            ` · ${t('receipts.form.expected', { quantity: formatQuantity(choice.expected) })}`}
        </span>
      </div>
      <span className="hidden text-right font-semibold tabular-nums md:col-span-2 md:block">
        {formatQuantity(choice.ordered)}
      </span>
      <div className="flex items-center gap-1 md:col-span-3">
        <Button
          variant="secondary"
          size="icon"
          className="shrink-0"
          aria-label={t('receipts.form.decrease', { name: choice.name })}
          onClick={() => {
            onStep(-1);
          }}
        >
          <Minus aria-hidden className="size-4" strokeWidth={2} />
        </Button>
        <TextField
          label={t('receipts.form.receivedFor', { name: choice.name })}
          hideLabel
          inputMode={quantityInputMode(allowDecimals)}
          autoComplete="off"
          compact
          className="w-20"
          inputClassName="text-center"
          invalid={message !== undefined}
          aria-describedby={message ? errorId : undefined}
          {...register(`quantities.${index}`)}
        />
        <Button
          variant="secondary"
          size="icon"
          className="shrink-0"
          aria-label={t('receipts.form.increase', { name: choice.name })}
          disabled={received !== null && received >= choice.expected}
          onClick={() => {
            onStep(1);
          }}
        >
          <Plus aria-hidden className="size-4" strokeWidth={2} />
        </Button>
      </div>
      <div className="justify-self-end md:col-span-2 md:justify-self-start">
        {control?.kind === 'complete' && <StatusBadge status="receiptComplete" />}
        {control?.kind === 'missing' && (
          <StatusBadge status="receiptMissing" detail={formatQuantity(control.quantity)} />
        )}
      </div>
      {message && (
        <p id={errorId} className="col-span-2 flex items-start gap-1.5 text-sm text-danger-fg md:col-span-12">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={2} />
          {message}
        </p>
      )}
    </li>
  );
}
