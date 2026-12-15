import { MessageCircle, Phone, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { useMoney } from '@/shared/hooks/useMoney';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { cn } from '@/shared/lib/cn';
import { formatDate } from '@/shared/lib/format/date';
import { formatPhone, phoneHref, whatsappHref } from '@/shared/lib/format/phone';
import { Alert } from '@/shared/ui/Alert';
import { buttonClasses } from '@/shared/ui/button-styles';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { ErrorState } from '@/shared/ui/ErrorState';
import { Skeleton } from '@/shared/ui/Skeleton';
import { useCollectionCustomer, useOpenInvoices } from '../api/queries';
import type { OpenInvoice } from '../api/types';
import { ActionForm } from './ActionForm';
import { CollectionHistory, PromiseList } from './CollectionHistory';
import { PromiseForm } from './PromiseForm';
import { ReminderForm } from './ReminderForm';

function InvoiceRow({
  invoice,
  selected,
  canRemind,
  canPay,
  onRemind,
}: {
  invoice: OpenInvoice;
  selected: boolean;
  canRemind: boolean;
  canPay: boolean;
  onRemind: () => void;
}) {
  const { t } = useTranslation('collections');
  const money = useMoney();
  const online = useOnlineStatus();
  const number = invoice.number ?? '';
  return (
    <li
      className={cn(
        // Selon la largeur du panneau (étroit à droite sur ordinateur), pas celle de l'écran
        'flex flex-col gap-2 border-l-3 py-3 pr-1 pl-3 @md:flex-row @md:items-center @md:justify-between',
        selected ? 'border-brand bg-brand-tint' : 'border-transparent',
      )}
    >
      <Link to={`/ventes/factures/${invoice.id}`} className="flex min-w-0 flex-col hover:underline">
        <span className="font-semibold text-text tabular-nums">
          {number} · {t('panel.invoices.remaining', { amount: money.format(invoice.balanceDue) })}
        </span>
        <span
          className={cn('text-sm tabular-nums', invoice.isOverdue ? 'text-danger-fg' : 'text-text-secondary')}
        >
          {invoice.isOverdue
            ? t('panel.invoices.overdue', { date: formatDate(invoice.dueDate) })
            : t('panel.invoices.due', { date: formatDate(invoice.dueDate) })}
        </span>
      </Link>
      <span className="flex shrink-0 gap-2">
        {canRemind &&
          (selected ? (
            <span className="inline-flex h-11 items-center text-sm font-semibold text-brand-dark">
              {t('panel.invoices.selected')}
            </span>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              aria-label={t('panel.invoices.remindInvoice', { number })}
              disabled={!online}
              onClick={onRemind}
            >
              {t('panel.invoices.remind')}
            </Button>
          ))}
        {canPay && (
          <ButtonLink
            to={`/ventes/factures/${invoice.id}/encaisser`}
            variant="ghost"
            size="sm"
            aria-label={t('panel.invoices.payInvoice', { number })}
            disabled={!online}
          >
            {t('panel.invoices.pay')}
          </ButtonLink>
        )}
      </span>
    </li>
  );
}

interface CustomerCollectionPanelProps {
  customerId: string;
  /** Facture choisie d'avance pour la relance (liste des factures en retard). */
  invoiceId?: string;
  /** Fermer le panneau (retour à la liste sur mobile). */
  closeHref: string;
}

/**
 * Recouvrement d'un client (panneau de droite) : ses factures à encaisser, la relance de
 * l'une d'elles, la promesse de paiement, l'appel ou la note, l'historique. Commercial : lecture seule
 * (cahier §2.1, l'API le laisse écrire).
 */
export function CustomerCollectionPanel({ customerId, invoiceId, closeHref }: CustomerCollectionPanelProps) {
  const { t } = useTranslation('collections');
  const money = useMoney();
  const getErrorMessage = useErrorMessage();
  const { role } = useCurrentUser();
  const canEdit = can(role, 'collections.edit');
  const canPay = can(role, 'payments.edit');
  const customer = useCollectionCustomer(customerId);
  const invoices = useOpenInvoices(customerId);
  const [selectedId, setSelectedId] = useState<string | null>(invoiceId ?? null);
  const openInvoices = invoices.data ?? [];
  // Par défaut, la facture choisie dans la liste, sinon la plus en retard (en tête de liste)
  const selected = openInvoices.find((invoice) => invoice.id === selectedId) ?? openInvoices[0] ?? null;

  if (customer.isPending) {
    return (
      <Card aria-busy className="flex flex-col gap-4 p-4 md:p-6">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-40 w-full" />
      </Card>
    );
  }
  if (customer.isError) {
    return (
      <Card>
        <ErrorState
          title={t('panel.error')}
          message={getErrorMessage(customer.error)}
          onRetry={() => void customer.refetch()}
          retrying={customer.isRefetching}
        />
      </Card>
    );
  }

  const data = customer.data;
  const whatsapp = whatsappHref(data.phone);

  return (
    <Card className="flex flex-col gap-5 p-4 md:p-6">
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="text-lg font-bold text-text">{t('reminder.title', { name: data.name })}</h2>
          <p className="text-sm text-text-secondary tabular-nums">
            {`${t('panel.balance')} ${money.format(data.balance)}`}
            {data.overdueAmount > 0 && (
              <span className="font-semibold text-danger-fg">{` · ${t('panel.overdue')} ${money.format(data.overdueAmount)}`}</span>
            )}
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <a href={phoneHref(data.phone)} className={buttonClasses('secondary', 'sm')}>
              <Phone aria-hidden className="size-4" strokeWidth={1.8} />
              {`${t('panel.call')} ${formatPhone(data.phone)}`}
            </a>
            {whatsapp && (
              <a
                href={whatsapp}
                target="_blank"
                rel="noreferrer"
                className={buttonClasses('secondary', 'sm')}
              >
                <MessageCircle aria-hidden className="size-4" strokeWidth={1.8} />
                {t('panel.whatsapp')}
              </a>
            )}
            <Link to={`/clients/${data.id}`} className={buttonClasses('ghost', 'sm')}>
              {t('panel.customer')}
            </Link>
          </div>
        </div>
        <Link to={closeHref} aria-label={t('panel.close')} className={buttonClasses('ghost', 'iconSm')}>
          <X aria-hidden className="size-5" strokeWidth={1.8} />
        </Link>
      </header>

      {!canEdit && <Alert tone="info">{t('panel.readOnly')}</Alert>}

      <section className="@container flex flex-col gap-2">
        <h3 className="text-md font-semibold text-text">{t('panel.invoices.title')}</h3>
        {invoices.isPending ? (
          <Skeleton className="h-16 w-full" />
        ) : invoices.isError ? (
          <p className="text-sm text-danger-fg">{`${t('panel.invoices.error')} ${getErrorMessage(invoices.error)}`}</p>
        ) : openInvoices.length === 0 ? (
          <p className="text-sm text-text-secondary">{t('panel.invoices.empty')}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border-subtle">
            {openInvoices.map((invoice) => (
              <InvoiceRow
                key={invoice.id}
                invoice={invoice}
                selected={canEdit && invoice.id === selected?.id}
                canRemind={canEdit}
                canPay={canPay}
                onRemind={() => {
                  setSelectedId(invoice.id);
                }}
              />
            ))}
          </ul>
        )}
      </section>

      {canEdit && selected && (
        <section className="flex flex-col gap-3 border-t border-border-subtle pt-4">
          <h3 className="text-md font-semibold text-text">
            {t('reminder.invoice', { number: selected.number ?? '' })}
          </h3>
          <ReminderForm invoice={selected} />
        </section>
      )}
      {canEdit && (
        <div className="flex flex-col gap-5 border-t border-border-subtle pt-4">
          <PromiseForm customerId={data.id} balance={data.balance} invoices={openInvoices} />
          <ActionForm customerId={data.id} />
        </div>
      )}
      <div className="flex flex-col gap-5 border-t border-border-subtle pt-4">
        <PromiseList customerId={data.id} canEdit={canEdit} />
        <CollectionHistory customerId={data.id} />
      </div>
    </Card>
  );
}
