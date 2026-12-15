import { ClipboardList, FileQuestion, MessageCircle, Pencil, Phone, Power } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { formatPhone, phoneHref, whatsappHref } from '@/shared/lib/format/phone';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { buttonClasses } from '@/shared/ui/button-styles';
import { Card } from '@/shared/ui/Card';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import type { SupplierDetail } from '../api/types';

interface SupplierHeaderProps {
  supplier: SupplierDetail;
  /** Administrateur, gestionnaire : demandes de prix, commandes, modification. */
  canEdit: boolean;
  onToggleActive: () => void;
  toggling: boolean;
}

export function SupplierHeader({ supplier, canEdit, onToggleActive, toggling }: SupplierHeaderProps) {
  const { t } = useTranslation('purchases');
  const online = useOnlineStatus();
  const whatsapp = supplier.phone ? whatsappHref(supplier.phone) : null;
  const meta = [supplier.phone ? formatPhone(supplier.phone) : null, supplier.city]
    .filter(Boolean)
    .join(' · ');
  const canOrder = canEdit && supplier.isActive;

  // Identité puis actions, empilées : côte à côte, six boutons écrasaient le nom sur ordinateur
  return (
    <Card className="flex flex-col gap-5 p-4 md:p-6">
      <div className="flex min-w-0 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight text-text">{supplier.name}</h1>
          <StatusBadge status={supplier.isActive ? 'customerActive' : 'customerInactive'} />
        </div>
        {meta && <p className="text-sm text-text-secondary tabular-nums">{meta}</p>}
      </div>

      <div className="flex flex-wrap gap-2">
        {canOrder && (
          <ButtonLink to={`/achats/demandes-de-prix/nouvelle?fournisseur=${supplier.id}`} disabled={!online}>
            <FileQuestion aria-hidden className="size-4.5" strokeWidth={1.8} />
            {t('suppliers.detail.newPriceRequest')}
          </ButtonLink>
        )}
        {/* Une seule action principale : le bon de commande est en bouton secondaire */}
        {canOrder && (
          <ButtonLink
            to={`/achats/bons-de-commande/nouveau?fournisseur=${supplier.id}`}
            variant="secondary"
            disabled={!online}
          >
            <ClipboardList aria-hidden className="size-4.5" strokeWidth={1.8} />
            {t('suppliers.detail.newOrder')}
          </ButtonLink>
        )}
        {supplier.phone && (
          <a href={phoneHref(supplier.phone)} className={buttonClasses('secondary', 'md')}>
            <Phone aria-hidden className="size-4.5" strokeWidth={1.8} />
            {t('suppliers.detail.call')}
          </a>
        )}
        {whatsapp && (
          <a href={whatsapp} target="_blank" rel="noreferrer" className={buttonClasses('secondary', 'md')}>
            <MessageCircle aria-hidden className="size-4.5" strokeWidth={1.8} />
            {t('suppliers.detail.whatsapp')}
          </a>
        )}
        {canEdit && (
          <>
            <ButtonLink
              to={`/achats/fournisseurs/${supplier.id}/modifier`}
              variant="secondary"
              disabled={!online}
            >
              <Pencil aria-hidden className="size-4.5" strokeWidth={1.8} />
              {t('suppliers.detail.edit')}
            </ButtonLink>
            <Button variant="ghost" onClick={onToggleActive} loading={toggling} disabled={!online}>
              {!toggling && <Power aria-hidden className="size-4.5" strokeWidth={1.8} />}
              {supplier.isActive ? t('suppliers.detail.deactivate') : t('suppliers.detail.reactivate')}
            </Button>
          </>
        )}
      </div>
    </Card>
  );
}
