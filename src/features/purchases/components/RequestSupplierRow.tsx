import { Ban, ClipboardPen, Copy, MessageCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/shared/auth/session';
import { useCopyToClipboard } from '@/shared/hooks/useCopyToClipboard';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { usePdfFile } from '@/shared/hooks/usePdfFile';
import { formatDate } from '@/shared/lib/format/date';
import { formatPhone, whatsappHref } from '@/shared/lib/format/phone';
import { formatQuantityWithUnit } from '@/shared/lib/format/quantity';
import { Button } from '@/shared/ui/Button';
import { pdfRowActions } from '@/shared/ui/pdf-row-actions';
import { type RowAction, RowActions } from '@/shared/ui/RowActions';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { OFFER_BADGE } from '@/shared/ui/status/purchase-status';
import { notify } from '@/shared/ui/toast';
import { purchaseKeys } from '../api/keys';
import { fetchPriceRequestPdf } from '../api/pdf';
import type { PriceRequestDetail, PriceRequestSupplier } from '../api/types';

interface RequestSupplierRowProps {
  request: PriceRequestDetail;
  entry: PriceRequestSupplier;
  /** Envoi (brouillon ou envoyée) et saisie des réponses (envoyée) : administrateur, gestionnaire. */
  canSend: boolean;
  canRecord: boolean;
  onRecord: () => void;
  onDecline: () => void;
}

/** Un fournisseur consulté : état de sa réponse, envoi de la demande (WhatsApp, PDF, copie), saisie de l'offre. */
export function RequestSupplierRow({
  request,
  entry,
  canSend,
  canRecord,
  onRecord,
  onDecline,
}: RequestSupplierRowProps) {
  const { t } = useTranslation('purchases');
  const online = useOnlineStatus();
  const { company } = useCurrentUser();
  const { copy } = useCopyToClipboard();
  const { supplier } = entry;
  const pdf = usePdfFile({
    queryKey: purchaseKeys.pdf('priceRequest', request.id, request.updatedAt, supplier.id),
    load: () => fetchPriceRequestPdf(request.id, supplier.id),
    fileName: `Demande-de-prix-${request.number}-${supplier.name}`,
    shareTitle: t('priceRequests.supplier.shareTitle', { number: request.number, company: company.name }),
  });

  const message = t('priceRequests.supplier.message', {
    name: supplier.name,
    lines: request.lines
      .map((line) =>
        t('priceRequests.supplier.messageLine', {
          quantity: formatQuantityWithUnit(line.quantity, line.product.unit),
          product: line.product.name,
        }),
      )
      .join(', '),
    deadline: request.responseDeadline
      ? t('priceRequests.supplier.messageDeadline', { date: formatDate(request.responseDeadline) })
      : '',
    company: company.name,
  });
  const whatsapp = entry.phone ? whatsappHref(entry.phone, message) : null;

  const quoted = entry.prices.length;
  const details = [
    entry.respondedAt
      ? t('priceRequests.supplier.answeredOn', { date: formatDate(entry.respondedAt) })
      : entry.sentAt
        ? t('priceRequests.supplier.sentOn', { date: formatDate(entry.sentAt) })
        : null,
    entry.status === 'ANSWERED'
      ? t('priceRequests.supplier.quoted', { count: quoted, total: request.lines.length })
      : null,
    entry.deliveryDays != null ? t('priceRequests.supplier.delivery', { count: entry.deliveryDays }) : null,
  ].filter(Boolean);

  const actions: RowAction[] = [];
  if (canSend) {
    if (whatsapp) {
      actions.push({
        id: 'whatsapp',
        label: t('priceRequests.supplier.whatsapp'),
        icon: MessageCircle,
        disabled: !online,
        onSelect: () => {
          window.open(whatsapp, '_blank', 'noopener');
        },
      });
    }
    actions.push(
      ...pdfRowActions(pdf, online, {
        download: t('priceRequests.supplier.pdfDownload'),
        share: t('priceRequests.supplier.pdfShare'),
      }),
      {
        id: 'copy',
        label: t('priceRequests.supplier.copy'),
        icon: Copy,
        onSelect: () => {
          void copy(message).then((copied) => {
            if (copied) notify.success(t('priceRequests.supplier.copied'));
            else notify.error(t('priceRequests.supplier.copyFailed'));
          });
        },
      },
    );
  }
  if (canRecord && entry.status !== 'DECLINED') {
    actions.push({
      id: 'decline',
      label: t('priceRequests.supplier.decline'),
      icon: Ban,
      danger: true,
      disabled: !online,
      onSelect: onDecline,
    });
  }

  return (
    <li className="flex flex-col gap-3 px-4 py-4 md:flex-row md:items-center md:justify-between md:px-6">
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-text">{supplier.name}</span>
          <StatusBadge status={OFFER_BADGE[entry.status]} />
        </div>
        {entry.phone && (
          <span className="text-sm text-text-secondary tabular-nums">{formatPhone(entry.phone)}</span>
        )}
        {details.length > 0 && <span className="text-sm text-text-secondary">{details.join(' · ')}</span>}
        {entry.conditions && <span className="text-sm text-text-secondary">{entry.conditions}</span>}
        {entry.declineReason && (
          <span className="text-sm text-text-secondary">
            {t('priceRequests.supplier.declineReason', { reason: entry.declineReason })}
          </span>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {canRecord && (
          <Button variant="secondary" size="sm" onClick={onRecord} disabled={!online}>
            <ClipboardPen aria-hidden className="size-4" strokeWidth={1.8} />
            {entry.status === 'ANSWERED'
              ? t('priceRequests.supplier.editOffer')
              : t('priceRequests.supplier.record')}
          </Button>
        )}
        <RowActions
          label={t('priceRequests.supplier.shareLabel', { name: supplier.name })}
          actions={actions}
        />
      </div>
    </li>
  );
}
