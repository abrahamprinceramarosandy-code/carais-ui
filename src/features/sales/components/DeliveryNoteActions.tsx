import { Ban, PackageCheck, Pencil } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { RowActions } from '@/shared/ui/RowActions';
import { notify } from '@/shared/ui/toast';
import { useDeliveryNoteTransition } from '../api/mutations';
import type { DeliveryNote } from '../api/types';
import { useDocumentPdf } from '../hooks/useDocumentPdf';
import { deliveryNoteActions } from '../lib/document-status';
import { pdfRowActions } from '@/shared/ui/pdf-row-actions';
import { PdfPreviewButton } from '@/shared/ui/PdfPreviewButton';

type Dialog = 'validate' | 'cancel';

/** BL préparé : valider (sortie de stock) en bouton principal, modifier, annuler ; PDF pour tous. */
export function DeliveryNoteActions({ note }: { note: DeliveryNote }) {
  const { t } = useTranslation('sales');
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const { role, company } = useCurrentUser();
  const canEdit = can(role, 'deliveryNotes.edit');
  const transition = useDeliveryNoteTransition(note.id);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const allowed = deliveryNoteActions(note.status);
  const pdf = useDocumentPdf({
    type: 'deliveryNote',
    id: note.id,
    version: note.updatedAt,
    fileName: `BL-${note.number}`,
    shareTitle: t('deliveries.actions.shareText', { number: note.number, company: company.name }),
  });
  const busy = !online || transition.isPending;

  const secondary = pdfRowActions(pdf, online, {
    download: t('deliveries.actions.pdfDownload'),
    share: t('deliveries.actions.share'),
  });
  if (canEdit && allowed.cancel) {
    secondary.push({
      id: 'cancel',
      label: t('deliveries.actions.cancel'),
      icon: Ban,
      danger: true,
      disabled: busy,
      onSelect: () => {
        transition.reset();
        setDialog('cancel');
      },
    });
  }

  const keys = {
    validate: {
      title: 'deliveries.actions.confirm.validateTitle',
      message: 'deliveries.actions.confirm.validateMessage',
      confirm: 'deliveries.actions.confirm.validateConfirm',
    },
    cancel: {
      title: 'deliveries.actions.confirm.cancelTitle',
      message: 'deliveries.actions.confirm.cancelMessage',
      confirm: 'deliveries.actions.confirm.cancelConfirm',
    },
  } as const;
  const dialogKeys = dialog ? keys[dialog] : null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {canEdit && allowed.validate && (
        <Button
          disabled={busy}
          onClick={() => {
            transition.reset();
            setDialog('validate');
          }}
        >
          <PackageCheck aria-hidden className="size-4.5" strokeWidth={2} />
          {t('deliveries.actions.validate')}
        </Button>
      )}
      {/* Les quantités se modifient d'après la commande : pas pour un BL sans commande */}
      {canEdit && allowed.edit && note.salesOrder && (
        <ButtonLink to={`/ventes/livraisons/${note.id}/modifier`} variant="secondary" disabled={!online}>
          <Pencil aria-hidden className="size-4.5" strokeWidth={1.8} />
          {t('deliveries.actions.edit')}
        </ButtonLink>
      )}
      <PdfPreviewButton pdf={pdf} online={online} />
      <RowActions label={t('deliveries.actions.label')} actions={secondary} />

      <ConfirmDialog
        open={dialog !== null}
        onOpenChange={(next) => {
          if (!next) setDialog(null);
        }}
        title={dialogKeys ? t(dialogKeys.title, { number: note.number }) : ''}
        message={dialogKeys ? t(dialogKeys.message) : ''}
        confirmLabel={dialogKeys ? t(dialogKeys.confirm) : ''}
        tone={dialog === 'cancel' ? 'danger' : 'primary'}
        requireReason={dialog === 'cancel'}
        pending={transition.isPending}
        error={transition.error ? getErrorMessage(transition.error) : null}
        onConfirm={(reason) => {
          if (!dialog) return;
          transition.mutate(dialog === 'validate' ? { action: 'validate' } : { action: 'cancel', reason }, {
            onSuccess: () => {
              notify.success(
                t(dialog === 'validate' ? 'deliveries.actions.validated' : 'deliveries.actions.cancelled', {
                  number: note.number,
                }),
              );
              setDialog(null);
            },
          });
        }}
      />
    </div>
  );
}
