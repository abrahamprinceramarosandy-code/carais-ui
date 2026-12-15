import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { usePendingLock } from '@/shared/hooks/usePendingLock';
import { Alert } from './Alert';
import { Button } from './Button';
import { Modal } from './Modal';
import { TextareaField } from './TextareaField';

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  message: string;
  confirmLabel: string;
  /** Champ motif obligatoire (annulations). */
  requireReason?: boolean;
  /** Champ motif facultatif (refus d'un devis). */
  optionalReason?: boolean;
  onConfirm: (reason: string) => void;
  pending?: boolean;
  error?: string | null;
  /** danger : action destructive (bouton rouge). */
  tone?: 'primary' | 'danger';
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  message,
  confirmLabel,
  requireReason = false,
  optionalReason = false,
  onConfirm,
  pending = false,
  error = null,
  tone = 'primary',
}: ConfirmDialogProps) {
  const { t } = useTranslation();
  const online = useOnlineStatus();
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | undefined>();
  const submitLock = usePendingLock(pending);

  // Remise à zéro à l'ouverture : le parent ferme souvent la fenêtre lui-même (succès, bouton « Annuler »)
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setReason('');
      setReasonError(undefined);
      submitLock.release();
    }
  }

  return (
    <Modal open={open} busy={pending} title={title} description={message} onOpenChange={onOpenChange}>
      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (requireReason && reason.trim() === '') {
            setReasonError(t('confirm.reasonRequired'));
            return;
          }
          if (submitLock.busy) return;
          submitLock.lock();
          onConfirm(reason.trim());
        }}
      >
        {error && <Alert tone="danger">{error}</Alert>}
        {(requireReason || optionalReason) && (
          <TextareaField
            label={requireReason ? t('confirm.reason') : t('confirm.reasonOptional')}
            rows={3}
            value={reason}
            error={reasonError}
            onChange={(event) => {
              setReason(event.target.value);
              setReasonError(undefined);
            }}
          />
        )}
        <div className="flex flex-col-reverse gap-2 md:flex-row md:justify-end">
          <Button
            variant="secondary"
            disabled={pending}
            onClick={() => {
              onOpenChange(false);
            }}
          >
            {t('actions.cancel')}
          </Button>
          <Button type="submit" variant={tone} loading={submitLock.busy} disabled={!online}>
            {confirmLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
