import { Ban, Lock, Pencil, Scale, Send } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { type RowAction, RowActions } from '@/shared/ui/RowActions';
import { notify } from '@/shared/ui/toast';
import { usePriceRequestTransition } from '../api/mutations';
import type { PriceRequestDetail } from '../api/types';
import { priceRequestActions } from '../lib/purchase-status';

type Dialog = 'send' | 'close' | 'cancel';

/** Étape suivante en bouton principal (envoyer, comparer), le reste dans le menu « … ». */
export function PriceRequestActions({ request }: { request: PriceRequestDetail }) {
  const { t } = useTranslation('purchases');
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const transition = usePriceRequestTransition(request.id);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const { role } = useCurrentUser();
  const allowed = priceRequestActions(request, can(role, 'purchases.edit'));
  const { number } = request;
  const busy = !online || transition.isPending;

  const open = (next: Dialog) => {
    transition.reset();
    setDialog(next);
  };

  const run = (action: Dialog, reason = '') => {
    const toast = { send: 'sent', close: 'closed', cancel: 'cancelled' } as const;
    transition.mutate(action === 'cancel' ? { action, reason } : { action }, {
      onSuccess: () => {
        notify.success(t(`priceRequests.actions.${toast[action]}`, { number }));
        setDialog(null);
      },
    });
  };

  const menu: RowAction[] = [];
  if (allowed.close) {
    menu.push({
      id: 'close',
      label: t('priceRequests.actions.close'),
      icon: Lock,
      disabled: busy,
      onSelect: () => {
        open('close');
      },
    });
  }
  if (allowed.cancel) {
    menu.push({
      id: 'cancel',
      label: t('priceRequests.actions.cancel'),
      icon: Ban,
      danger: true,
      disabled: busy,
      onSelect: () => {
        open('cancel');
      },
    });
  }

  const confirm = {
    send: { title: 'sendTitle', message: 'sendMessage', confirm: 'sendConfirm' },
    close: { title: 'closeTitle', message: 'closeMessage', confirm: 'closeConfirm' },
    cancel: { title: 'cancelTitle', message: 'cancelMessage', confirm: 'cancelConfirm' },
  } as const;
  const current = dialog ? confirm[dialog] : null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {allowed.send && (
        <Button
          onClick={() => {
            open('send');
          }}
          disabled={busy}
        >
          <Send aria-hidden className="size-4.5" strokeWidth={1.8} />
          {t('priceRequests.actions.send')}
        </Button>
      )}
      {allowed.compare && (
        <ButtonLink to={`/achats/demandes-de-prix/${request.id}/comparer`}>
          <Scale aria-hidden className="size-4.5" strokeWidth={1.8} />
          {t('priceRequests.actions.compare')}
        </ButtonLink>
      )}
      {allowed.edit && (
        <ButtonLink
          to={`/achats/demandes-de-prix/${request.id}/modifier`}
          variant="secondary"
          disabled={!online}
        >
          <Pencil aria-hidden className="size-4.5" strokeWidth={1.8} />
          {t('priceRequests.actions.edit')}
        </ButtonLink>
      )}
      <RowActions label={t('priceRequests.actions.label')} actions={menu} />
      <ConfirmDialog
        open={dialog !== null}
        onOpenChange={(next) => {
          if (!next) setDialog(null);
        }}
        title={current ? t(`priceRequests.actions.confirm.${current.title}`, { number }) : ''}
        message={current ? t(`priceRequests.actions.confirm.${current.message}`) : ''}
        confirmLabel={current ? t(`priceRequests.actions.confirm.${current.confirm}`) : ''}
        requireReason={dialog === 'cancel'}
        tone={dialog === 'cancel' ? 'danger' : 'primary'}
        pending={transition.isPending}
        error={transition.error ? getErrorMessage(transition.error) : null}
        onConfirm={(reason) => {
          if (dialog) run(dialog, reason);
        }}
      />
    </div>
  );
}
