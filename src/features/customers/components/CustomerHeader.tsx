import { FilePlus, MessageCircle, Pencil, Phone, Power, ReceiptText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { formatPhone, phoneHref, whatsappHref } from '@/shared/lib/format/phone';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { buttonClasses } from '@/shared/ui/button-styles';
import { Card } from '@/shared/ui/Card';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import type { CustomerDetail } from '../api/types';

function initials(name: string): string {
  const words = name
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return words
    .slice(0, 2)
    .map((word) => word[0] ?? '')
    .join('')
    .toUpperCase();
}

interface CustomerHeaderProps {
  customer: CustomerDetail;
  canEdit: boolean;
  /** Rôle autorisé à créer un devis (et client actif). */
  canCreateQuote: boolean;
  onToggleActive: () => void;
  toggling: boolean;
}

export function CustomerHeader({
  customer,
  canEdit,
  canCreateQuote,
  onToggleActive,
  toggling,
}: CustomerHeaderProps) {
  const { t } = useTranslation('customers');
  const online = useOnlineStatus();
  const whatsapp = whatsappHref(customer.phone);
  const meta = [formatPhone(customer.phone), customer.city].filter(Boolean).join(' · ');

  // Identité puis actions, empilées : côte à côte, six boutons écrasaient le nom sur ordinateur
  return (
    <Card className="flex flex-col gap-5 p-4 md:p-6">
      <div className="flex min-w-0 items-start gap-4">
        <span
          aria-hidden
          className="flex size-14 shrink-0 items-center justify-center rounded-full bg-brand-tint text-lg font-bold text-brand"
        >
          {initials(customer.name)}
        </span>
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-text">{customer.name}</h1>
            <StatusBadge status={customer.isActive ? 'customerActive' : 'customerInactive'} />
          </div>
          <p className="text-sm text-text-secondary">
            {t(`type.${customer.type}`)} · <span className="tabular-nums">{meta}</span>
          </p>
          {customer.salesRep && (
            <p className="text-sm text-text-secondary">
              {t('detail.salesRep', { name: customer.salesRep.fullName })}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {canCreateQuote && (
          <ButtonLink to={`/ventes/devis/nouveau?client=${customer.id}`} disabled={!online}>
            <FilePlus aria-hidden className="size-4.5" strokeWidth={1.8} />
            {t('detail.newQuote')}
          </ButtonLink>
        )}
        {/* Une seule action principale : la facture est en bouton secondaire */}
        {canCreateQuote && (
          <ButtonLink
            to={`/ventes/factures/nouvelle?client=${customer.id}`}
            variant="secondary"
            disabled={!online}
          >
            <ReceiptText aria-hidden className="size-4.5" strokeWidth={1.8} />
            {t('detail.newInvoice')}
          </ButtonLink>
        )}
        <a href={phoneHref(customer.phone)} className={buttonClasses('secondary', 'md')}>
          <Phone aria-hidden className="size-4.5" strokeWidth={1.8} />
          {t('detail.call')}
        </a>
        {whatsapp && (
          <a href={whatsapp} target="_blank" rel="noreferrer" className={buttonClasses('secondary', 'md')}>
            <MessageCircle aria-hidden className="size-4.5" strokeWidth={1.8} />
            {t('detail.whatsapp')}
          </a>
        )}
        {canEdit && (
          <>
            <ButtonLink to={`/clients/${customer.id}/modifier`} variant="secondary" disabled={!online}>
              <Pencil aria-hidden className="size-4.5" strokeWidth={1.8} />
              {t('detail.edit')}
            </ButtonLink>
            <Button variant="ghost" onClick={onToggleActive} loading={toggling} disabled={!online}>
              {!toggling && <Power aria-hidden className="size-4.5" strokeWidth={1.8} />}
              {customer.isActive ? t('detail.deactivate') : t('detail.reactivate')}
            </Button>
          </>
        )}
      </div>
    </Card>
  );
}
