import { Check, Copy, MessageCircle } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCopyToClipboard } from '@/shared/hooks/useCopyToClipboard';
import { isHttpsUrl } from '@/shared/lib/external-link';
import { formatDate, formatTime } from '@/shared/lib/format/date';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { buttonClasses } from '@/shared/ui/button-styles';
import { Modal } from '@/shared/ui/Modal';
import { TextField } from '@/shared/ui/TextField';
import type { Invitation } from '../api/types';

export interface InvitationResult {
  name: string;
  invitation: Invitation;
  /** Nouvelle invitation, ou nouveau lien pour un membre existant. */
  kind: 'invite' | 'link';
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const { t } = useTranslation('settings');
  const { copy, copied } = useCopyToClipboard();
  const [failed, setFailed] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      <Button
        variant="secondary"
        fullWidth
        onClick={() => {
          void copy(text).then((ok) => {
            setFailed(!ok);
          });
        }}
      >
        {copied ? (
          <Check aria-hidden className="size-4.5 text-success" strokeWidth={2} />
        ) : (
          <Copy aria-hidden className="size-4.5" strokeWidth={1.8} />
        )}
        <span aria-live="polite">{copied ? t('team.invitation.copied') : label}</span>
      </Button>
      {failed && <Alert tone="warning">{t('team.invitation.copyFailed')}</Alert>}
    </div>
  );
}

/**
 * Lien d'invitation (ou de nouveau mot de passe) : l'API ne l'envoie pas elle-même,
 * l'administrateur le transmet par WhatsApp ou le copie.
 */
export function InvitationDialog({
  result,
  onClose,
}: {
  result: InvitationResult | null;
  onClose: () => void;
}) {
  const { t } = useTranslation('settings');
  const invitation = result?.invitation;
  return (
    <Modal
      open={result !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={result?.kind === 'link' ? t('team.invitation.titleLink') : t('team.invitation.title')}
      description={
        result && invitation
          ? t('team.invitation.description', {
              name: result.name,
              date: formatDate(invitation.expiresAt),
              time: formatTime(invitation.expiresAt),
            })
          : undefined
      }
    >
      {invitation && (
        <div className="flex flex-col gap-5">
          <TextField
            label={t('team.invitation.link')}
            value={invitation.invitationUrl}
            readOnly
            spellCheck={false}
            onFocus={(event) => {
              event.target.select();
            }}
          />
          <div className="flex flex-col gap-1.5">
            <p className="text-sm font-semibold text-text">{t('team.invitation.message')}</p>
            <p className="rounded-control bg-surface-alt px-4 py-3 text-sm whitespace-pre-line text-text-secondary">
              {invitation.message}
            </p>
          </div>
          <div className="flex flex-col gap-2">
            {isHttpsUrl(invitation.whatsappUrl) && (
              <a
                href={invitation.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClasses('primary', 'md', true)}
              >
                <MessageCircle aria-hidden className="size-4.5" strokeWidth={1.8} />
                {t('team.invitation.whatsapp')}
              </a>
            )}
            <div className="grid gap-2 md:grid-cols-2">
              <CopyButton text={invitation.message} label={t('team.invitation.copyMessage')} />
              <CopyButton text={invitation.invitationUrl} label={t('team.invitation.copyLink')} />
            </div>
            <Button variant="ghost" fullWidth onClick={onClose}>
              {t('team.invitation.done')}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
