import { Ban, PackageCheck, Pencil, Send } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { usePdfFile } from '@/shared/hooks/usePdfFile';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { pdfRowActions } from '@/shared/ui/pdf-row-actions';
import { PdfPreviewButton } from '@/shared/ui/PdfPreviewButton';
import { type RowAction, RowActions } from '@/shared/ui/RowActions';
import { notify } from '@/shared/ui/toast';
import { purchaseKeys } from '../api/keys';
import { usePurchaseOrderTransition } from '../api/mutations';
import { fetchPurchaseOrderPdf } from '../api/pdf';
import type { PurchaseOrderDetail } from '../api/types';
import { purchaseOrderActions } from '../lib/purchase-status';

type Dialog = 'send' | 'cancel';

/** Envoyer (brouillon) ou réceptionner (envoyé) en bouton principal ; PDF, modification et annulation à côté. */
export function PurchaseOrderActions({ order }: { order: PurchaseOrderDetail }) {
  const { t } = useTranslation('purchases');
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const { role, company } = useCurrentUser();
  const canEdit = can(role, 'purchases.edit');
  const canReceive = can(role, 'purchases.receive');
  const transition = usePurchaseOrderTransition(order.id);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const allowed = purchaseOrderActions(order);
  const { number } = order;
  const pdf = usePdfFile({
    queryKey: purchaseKeys.pdf('purchaseOrder', order.id, order.updatedAt),
    load: () => fetchPurchaseOrderPdf(order.id),
    fileName: `Bon-de-commande-${number}`,
    shareTitle: t('orders.actions.shareTitle', { number, company: company.name }),
  });
  const busy = !online || transition.isPending;

  const open = (next: Dialog) => {
    transition.reset();
    setDialog(next);
  };

  const menu: RowAction[] = [
    ...pdfRowActions(pdf, online, {
      download: t('priceRequests.supplier.pdfDownload'),
      share: t('priceRequests.supplier.pdfShare'),
    }),
  ];
  if (canEdit && allowed.cancel) {
    menu.push({
      id: 'cancel',
      label: t('orders.actions.cancel'),
      icon: Ban,
      danger: true,
      disabled: busy,
      onSelect: () => {
        open('cancel');
      },
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {canEdit && allowed.send && (
        <Button
          onClick={() => {
            open('send');
          }}
          disabled={busy}
        >
          <Send aria-hidden className="size-4.5" strokeWidth={1.8} />
          {t('orders.actions.send')}
        </Button>
      )}
      {canReceive && allowed.receive && (
        <ButtonLink to={`/achats/bons-de-commande/${order.id}/recevoir`} disabled={!online}>
          <PackageCheck aria-hidden className="size-4.5" strokeWidth={1.8} />
          {t('orders.actions.receive')}
        </ButtonLink>
      )}
      <PdfPreviewButton pdf={pdf} online={online} />
      {canEdit && allowed.edit && (
        <ButtonLink
          to={`/achats/bons-de-commande/${order.id}/modifier`}
          variant="secondary"
          disabled={!online}
        >
          <Pencil aria-hidden className="size-4.5" strokeWidth={1.8} />
          {t('orders.actions.edit')}
        </ButtonLink>
      )}
      <RowActions label={t('orders.actions.label')} actions={menu} />
      <ConfirmDialog
        open={dialog !== null}
        onOpenChange={(next) => {
          if (!next) setDialog(null);
        }}
        title={
          dialog === 'cancel'
            ? t('orders.actions.confirm.cancelTitle', { number })
            : t('orders.actions.confirm.sendTitle', { number })
        }
        message={
          dialog === 'cancel'
            ? t('orders.actions.confirm.cancelMessage')
            : t('orders.actions.confirm.sendMessage')
        }
        confirmLabel={
          dialog === 'cancel'
            ? t('orders.actions.confirm.cancelConfirm')
            : t('orders.actions.confirm.sendConfirm')
        }
        requireReason={dialog === 'cancel'}
        tone={dialog === 'cancel' ? 'danger' : 'primary'}
        pending={transition.isPending}
        error={transition.error ? getErrorMessage(transition.error) : null}
        onConfirm={(reason) => {
          if (!dialog) return;
          transition.mutate(dialog === 'cancel' ? { action: 'cancel', reason } : { action: 'send' }, {
            onSuccess: () => {
              notify.success(
                t(dialog === 'cancel' ? 'orders.actions.cancelled' : 'orders.actions.sent', { number }),
              );
              setDialog(null);
            },
          });
        }}
      />
    </div>
  );
}
