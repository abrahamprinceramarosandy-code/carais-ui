import { Ban, Check, Copy, Download, Eye, Pencil, Send, Share2, ShoppingBag, ThumbsDown } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useCurrentUser } from '@/shared/auth/session';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { type RowAction, RowActions } from '@/shared/ui/RowActions';
import { notify } from '@/shared/ui/toast';
import { useConvertQuote, useDuplicateQuote, useQuoteTransition } from '../api/mutations';
import type { Quote } from '../api/types';
import { useDocumentPdf } from '../hooks/useDocumentPdf';
import { quoteActions, quotePrimaryAction } from '../lib/quote-status';

type Dialog = 'send' | 'accept' | 'refuse' | 'cancel' | 'convert';

const PRIMARY_ICONS = { send: Send, accept: Check, convert: ShoppingBag } as const;

/** Étape suivante en bouton principal, PDF, et les autres actions dans le menu « … ». */
export function QuoteActions({ quote, canEdit }: { quote: Quote; canEdit: boolean }) {
  const { t } = useTranslation('sales');
  const navigate = useNavigate();
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const { company } = useCurrentUser();
  const pdf = useDocumentPdf({
    type: 'quote',
    id: quote.id,
    version: quote.updatedAt,
    fileName: `Devis-${quote.number}`,
    shareTitle: t('actions.shareText', { number: quote.number, company: company.name }),
  });
  const transition = useQuoteTransition(quote.id);
  const duplicate = useDuplicateQuote(quote.id);
  const convert = useConvertQuote(quote.id);
  const [dialog, setDialog] = useState<Dialog | null>(null);

  const allowed = quoteActions(quote.status);
  const primary = canEdit ? quotePrimaryAction(quote.status) : null;
  const number = quote.number;
  const PrimaryIcon = primary ? PRIMARY_ICONS[primary] : null;
  const busy = !online || transition.isPending || duplicate.isPending || convert.isPending;

  const open = (next: Dialog) => {
    transition.reset();
    convert.reset();
    setDialog(next);
  };

  const runTransition = (action: 'send' | 'accept' | 'refuse' | 'cancel', reason = '') => {
    const toast = {
      send: 'actions.sent',
      accept: 'actions.accepted',
      refuse: 'actions.refused',
      cancel: 'actions.cancelled',
    } as const;
    const payload = action === 'refuse' || action === 'cancel' ? { action, reason } : { action };
    transition.mutate(payload, {
      onSuccess: () => {
        notify.success(t(toast[action], { number }));
        setDialog(null);
      },
    });
  };

  const secondary: RowAction[] = [
    {
      id: 'download',
      label: t('actions.pdfDownload'),
      icon: Download,
      disabled: !online || pdf.pending !== null,
      onSelect: pdf.download,
    },
  ];
  if (pdf.shareSupported) {
    secondary.push({
      id: 'share',
      label: t('actions.share'),
      icon: Share2,
      disabled: !online || !pdf.shareReady,
      onSelect: pdf.share,
    });
  }
  if (canEdit) {
    if (allowed.accept && primary !== 'accept') {
      secondary.push({
        id: 'accept',
        label: t('actions.accept'),
        icon: Check,
        disabled: busy,
        onSelect: () => {
          open('accept');
        },
      });
    }
    if (allowed.refuse) {
      secondary.push({
        id: 'refuse',
        label: t('actions.refuse'),
        icon: ThumbsDown,
        disabled: busy,
        onSelect: () => {
          open('refuse');
        },
      });
    }
    if (allowed.convert && primary !== 'convert') {
      secondary.push({
        id: 'convert',
        label: t('actions.convert'),
        icon: ShoppingBag,
        disabled: busy,
        onSelect: () => {
          open('convert');
        },
      });
    }
    secondary.push({
      id: 'duplicate',
      label: t('actions.duplicate'),
      icon: Copy,
      disabled: busy,
      onSelect: () => {
        duplicate.mutate(undefined, {
          onSuccess: (copy) => {
            notify.success(t('actions.duplicated', { number: copy.number }));
            void navigate(`/ventes/devis/${copy.id}`);
          },
          onError: (error) => {
            notify.error(getErrorMessage(error));
          },
        });
      },
    });
    if (allowed.cancel) {
      secondary.push({
        id: 'cancel',
        label: t('actions.cancel'),
        icon: Ban,
        danger: true,
        disabled: busy,
        onSelect: () => {
          open('cancel');
        },
      });
    }
  }

  const dialogError = transition.error ?? convert.error;
  const confirmKeys = {
    send: {
      title: 'actions.confirm.sendTitle',
      message: 'actions.confirm.sendMessage',
      confirm: 'actions.confirm.sendConfirm',
    },
    accept: {
      title: 'actions.confirm.acceptTitle',
      message: 'actions.confirm.acceptMessage',
      confirm: 'actions.confirm.acceptConfirm',
    },
    refuse: {
      title: 'actions.confirm.refuseTitle',
      message: 'actions.confirm.refuseMessage',
      confirm: 'actions.confirm.refuseConfirm',
    },
    cancel: {
      title: 'actions.confirm.cancelTitle',
      message: 'actions.confirm.cancelMessage',
      confirm: 'actions.confirm.cancelConfirm',
    },
    convert: {
      title: 'actions.confirm.convertTitle',
      message: 'actions.confirm.convertMessage',
      confirm: 'actions.confirm.convertConfirm',
    },
  } as const;
  const keys = dialog ? confirmKeys[dialog] : null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {primary && PrimaryIcon && (
        <Button
          disabled={busy}
          onClick={() => {
            open(primary);
          }}
        >
          <PrimaryIcon aria-hidden className="size-4.5" strokeWidth={2} />
          {t(`actions.${primary}`)}
        </Button>
      )}
      {canEdit && allowed.edit && (
        <ButtonLink to={`/ventes/devis/${quote.id}/modifier`} variant="secondary" disabled={!online}>
          <Pencil aria-hidden className="size-4.5" strokeWidth={1.8} />
          {t('actions.edit')}
        </ButtonLink>
      )}
      <Button
        variant="secondary"
        onClick={pdf.preview}
        loading={pdf.pending === 'preview'}
        disabled={!online}
      >
        {pdf.pending !== 'preview' && <Eye aria-hidden className="size-4.5" strokeWidth={1.8} />}
        {t('actions.pdfPreview')}
      </Button>
      <RowActions label={t('actions.label')} actions={secondary} />

      <ConfirmDialog
        open={dialog !== null}
        onOpenChange={(next) => {
          if (!next) setDialog(null);
        }}
        title={keys ? t(keys.title, { number }) : ''}
        message={keys ? t(keys.message) : ''}
        confirmLabel={keys ? t(keys.confirm) : ''}
        tone={dialog === 'cancel' ? 'danger' : 'primary'}
        requireReason={dialog === 'cancel'}
        optionalReason={dialog === 'refuse'}
        pending={transition.isPending || convert.isPending}
        error={dialogError ? getErrorMessage(dialogError) : null}
        onConfirm={(reason) => {
          if (dialog === 'convert') {
            convert.mutate(undefined, {
              onSuccess: (order) => {
                notify.success(t('actions.convertedToast', { number: order.number }));
                setDialog(null);
                void navigate(`/ventes/commandes/${order.id}`);
              },
            });
          } else if (dialog) {
            runTransition(dialog, reason);
          }
        }}
      />
    </div>
  );
}
