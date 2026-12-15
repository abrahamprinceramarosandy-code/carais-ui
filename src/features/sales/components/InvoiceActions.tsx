import { Ban, BadgeCheck, HandCoins, Pencil, Trash2 } from 'lucide-react';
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
import { RowActions } from '@/shared/ui/RowActions';
import { notify } from '@/shared/ui/toast';
import { useDeleteInvoice, useInvoiceTransition } from '../api/mutations';
import type { Invoice } from '../api/types';
import { useDocumentPdf } from '../hooks/useDocumentPdf';
import { invoiceActions } from '../lib/document-status';
import { pdfRowActions } from '@/shared/ui/pdf-row-actions';
import { PdfPreviewButton } from '@/shared/ui/PdfPreviewButton';

type Dialog = 'validate' | 'remove' | 'cancel';

/**
 * Brouillon : valider (bouton principal), modifier, supprimer. Facture émise : encaisser (bouton
 * principal) ; annuler, administrateur seulement, avec motif (l'API refuse tant qu'un paiement est actif : son
 * message s'affiche dans la fenêtre). PDF pour tous.
 */
export function InvoiceActions({ invoice }: { invoice: Invoice }) {
  const { t } = useTranslation('sales');
  const navigate = useNavigate();
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const { role, company } = useCurrentUser();
  const canEdit = can(role, 'sales.edit');
  const canPay = can(role, 'payments.edit');
  const canCancel = can(role, 'invoices.cancel');
  const transition = useInvoiceTransition(invoice.id);
  const remove = useDeleteInvoice(invoice.id);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const allowed = invoiceActions(invoice);
  const label = invoice.number ?? t('invoices.list.draft');
  const pdf = useDocumentPdf({
    type: 'invoice',
    id: invoice.id,
    version: invoice.updatedAt,
    fileName: invoice.number ? `Facture-${invoice.number}` : 'Facture-brouillon',
    shareTitle: t('invoices.actions.shareText', { number: label, company: company.name }),
  });
  const busy = !online || transition.isPending || remove.isPending;

  const open = (next: Dialog) => {
    transition.reset();
    remove.reset();
    setDialog(next);
  };

  const secondary = pdfRowActions(pdf, online, {
    download: t('invoices.actions.pdfDownload'),
    share: t('invoices.actions.share'),
  });
  if (canEdit && allowed.remove) {
    secondary.push({
      id: 'remove',
      label: t('invoices.actions.remove'),
      icon: Trash2,
      danger: true,
      disabled: busy,
      onSelect: () => {
        open('remove');
      },
    });
  }
  if (canCancel && allowed.cancel) {
    secondary.push({
      id: 'cancel',
      label: t('invoices.actions.cancel'),
      icon: Ban,
      danger: true,
      disabled: busy,
      onSelect: () => {
        open('cancel');
      },
    });
  }

  const keys = {
    validate: {
      title: 'invoices.actions.confirm.validateTitle',
      message: 'invoices.actions.confirm.validateMessage',
      confirm: 'invoices.actions.confirm.validateConfirm',
    },
    remove: {
      title: 'invoices.actions.confirm.removeTitle',
      message: 'invoices.actions.confirm.removeMessage',
      confirm: 'invoices.actions.confirm.removeConfirm',
    },
    cancel: {
      title: 'invoices.actions.confirm.cancelTitle',
      message: 'invoices.actions.confirm.cancelMessage',
      confirm: 'invoices.actions.confirm.cancelConfirm',
    },
  } as const;
  const dialogKeys = dialog ? keys[dialog] : null;
  const dialogError = transition.error ?? remove.error;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {canEdit && allowed.validate && (
        <Button
          disabled={busy}
          onClick={() => {
            open('validate');
          }}
        >
          <BadgeCheck aria-hidden className="size-4.5" strokeWidth={2} />
          {t('invoices.actions.validate')}
        </Button>
      )}
      {canPay && allowed.pay && (
        <ButtonLink to={`/ventes/factures/${invoice.id}/encaisser`} disabled={!online}>
          <HandCoins aria-hidden className="size-4.5" strokeWidth={2} />
          {t('invoices.actions.pay')}
        </ButtonLink>
      )}
      {canEdit && allowed.edit && (
        <ButtonLink to={`/ventes/factures/${invoice.id}/modifier`} variant="secondary" disabled={!online}>
          <Pencil aria-hidden className="size-4.5" strokeWidth={1.8} />
          {t('invoices.actions.edit')}
        </ButtonLink>
      )}
      <PdfPreviewButton pdf={pdf} online={online} />
      <RowActions label={t('invoices.actions.label')} actions={secondary} />

      <ConfirmDialog
        open={dialog !== null}
        onOpenChange={(next) => {
          if (!next) setDialog(null);
        }}
        title={dialogKeys ? t(dialogKeys.title, { number: label }) : ''}
        message={dialogKeys ? t(dialogKeys.message) : ''}
        confirmLabel={dialogKeys ? t(dialogKeys.confirm) : ''}
        tone={dialog === 'validate' ? 'primary' : 'danger'}
        requireReason={dialog === 'cancel'}
        pending={transition.isPending || remove.isPending}
        error={dialogError ? getErrorMessage(dialogError) : null}
        onConfirm={(reason) => {
          if (dialog === 'remove') {
            remove.mutate(undefined, {
              onSuccess: () => {
                notify.success(t('invoices.actions.removed'));
                setDialog(null);
                void navigate('/ventes/factures', { replace: true });
              },
            });
          } else if (dialog) {
            transition.mutate(dialog === 'validate' ? { action: 'validate' } : { action: 'cancel', reason }, {
              onSuccess: (saved) => {
                notify.success(
                  t(dialog === 'validate' ? 'invoices.actions.validated' : 'invoices.actions.cancelled', {
                    number: saved.number ?? label,
                  }),
                );
                setDialog(null);
              },
            });
          }
        }}
      />
    </div>
  );
}
