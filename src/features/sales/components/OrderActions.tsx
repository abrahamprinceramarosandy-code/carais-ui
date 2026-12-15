import { Ban, Pencil, ReceiptText, Truck } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { type RowAction, RowActions } from '@/shared/ui/RowActions';
import { notify } from '@/shared/ui/toast';
import { useCancelOrder, useInvoiceOrder } from '../api/mutations';
import type { SalesOrder } from '../api/types';
import { orderActions, type OrderInvoiceState, orderPrimaryAction } from '../lib/document-status';
import { useDocumentPdf } from '../hooks/useDocumentPdf';
import { pdfRowActions } from '@/shared/ui/pdf-row-actions';
import { PdfPreviewButton } from '@/shared/ui/PdfPreviewButton';

type Dialog = 'invoice' | 'cancel';

/** Étape suivante (livrer, sinon facturer) en bouton principal ; modifier ; le reste dans « … ». */
export function OrderActions({ order, invoice }: { order: SalesOrder; invoice: OrderInvoiceState }) {
  const { t } = useTranslation('sales');
  const navigate = useNavigate();
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const { role, company } = useCurrentUser();
  const canEdit = can(role, 'sales.edit');
  // Le PDF porte les prix : pas pour le magasinier (il lit la commande pour livrer)
  const canSeePdf = can(role, 'sales.view');
  const pdf = useDocumentPdf({
    type: 'salesOrder',
    id: order.id,
    version: order.updatedAt,
    fileName: `Commande-${order.number}`,
    shareTitle: t('orders.actions.shareText', { number: order.number, company: company.name }),
    enabled: canSeePdf,
  });
  const canDeliver = can(role, 'deliveryNotes.edit');
  const createInvoice = useInvoiceOrder(order.id);
  const cancel = useCancelOrder(order.id);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const allowed = orderActions(order, invoice);
  const primary = orderPrimaryAction(allowed, canDeliver, canEdit);
  const busy = !online || createInvoice.isPending || cancel.isPending;

  const open = (next: Dialog) => {
    createInvoice.reset();
    cancel.reset();
    setDialog(next);
  };

  const secondary: RowAction[] = canSeePdf
    ? pdfRowActions(pdf, online, {
        download: t('orders.actions.pdfDownload'),
        share: t('orders.actions.share'),
      })
    : [];
  if (canEdit && allowed.invoice && primary !== 'invoice') {
    secondary.push({
      id: 'invoice',
      label: t('orders.actions.invoice'),
      icon: ReceiptText,
      disabled: busy,
      onSelect: () => {
        open('invoice');
      },
    });
  }
  if (canEdit && allowed.cancel) {
    secondary.push({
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

  const keys = {
    invoice: {
      title: 'orders.actions.confirm.invoiceTitle',
      message: 'orders.actions.confirm.invoiceMessage',
      confirm: 'orders.actions.confirm.invoiceConfirm',
    },
    cancel: {
      title: 'orders.actions.confirm.cancelTitle',
      message: 'orders.actions.confirm.cancelMessage',
      confirm: 'orders.actions.confirm.cancelConfirm',
    },
  } as const;
  const dialogKeys = dialog ? keys[dialog] : null;
  const dialogError = createInvoice.error ?? cancel.error;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {primary === 'deliver' && (
        <ButtonLink to={`/ventes/commandes/${order.id}/livrer`} disabled={!online}>
          <Truck aria-hidden className="size-4.5" strokeWidth={2} />
          {t('orders.actions.deliver')}
        </ButtonLink>
      )}
      {primary === 'invoice' && (
        <Button
          disabled={busy}
          onClick={() => {
            open('invoice');
          }}
        >
          <ReceiptText aria-hidden className="size-4.5" strokeWidth={2} />
          {t('orders.actions.invoice')}
        </Button>
      )}
      {canEdit && allowed.edit && (
        <ButtonLink to={`/ventes/commandes/${order.id}/modifier`} variant="secondary" disabled={!online}>
          <Pencil aria-hidden className="size-4.5" strokeWidth={1.8} />
          {t('orders.actions.edit')}
        </ButtonLink>
      )}
      {canSeePdf && <PdfPreviewButton pdf={pdf} online={online} />}
      {secondary.length > 0 && <RowActions label={t('orders.actions.label')} actions={secondary} />}

      <ConfirmDialog
        open={dialog !== null}
        onOpenChange={(next) => {
          if (!next) setDialog(null);
        }}
        title={dialogKeys ? t(dialogKeys.title, { number: order.number }) : ''}
        message={dialogKeys ? t(dialogKeys.message) : ''}
        confirmLabel={dialogKeys ? t(dialogKeys.confirm) : ''}
        tone={dialog === 'cancel' ? 'danger' : 'primary'}
        requireReason={dialog === 'cancel'}
        pending={createInvoice.isPending || cancel.isPending}
        error={dialogError ? getErrorMessage(dialogError) : null}
        onConfirm={(reason) => {
          if (dialog === 'invoice') {
            createInvoice.mutate(undefined, {
              onSuccess: (created) => {
                notify.success(t('orders.actions.invoiced'));
                setDialog(null);
                void navigate(`/ventes/factures/${created.id}`);
              },
            });
          } else if (dialog === 'cancel') {
            cancel.mutate(reason, {
              onSuccess: () => {
                notify.success(t('orders.actions.cancelled', { number: order.number }));
                setDialog(null);
              },
            });
          }
        }}
      />
    </div>
  );
}
