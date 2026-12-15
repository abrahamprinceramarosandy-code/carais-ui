import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ReactNode, RefObject } from 'react';
import { useTranslation } from 'react-i18next';

interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  /** Empêche la fermeture pendant un envoi. */
  busy?: boolean;
  /** Champ à focaliser à l'ouverture (par défaut : le premier élément, le bouton Fermer). */
  initialFocus?: RefObject<HTMLElement | null>;
}

/** Fenêtre de dialogue : centrée sur ordinateur, ancrée en bas sur mobile. */
export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  busy = false,
  initialFocus,
}: ModalProps) {
  const { t } = useTranslation();
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!busy) onOpenChange(next);
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ink-deep/40" />
        <Dialog.Content
          // Sans description, on le signale à Radix (sinon avertissement d'accessibilité)
          {...(description ? {} : { 'aria-describedby': undefined })}
          onOpenAutoFocus={(event) => {
            if (!initialFocus?.current) return;
            event.preventDefault();
            initialFocus.current.focus();
          }}
          className="fixed inset-x-0 bottom-0 z-50 max-h-dvh overflow-y-auto rounded-t-card bg-surface px-5 pt-5 pb-safe shadow-overlay md:inset-x-auto md:top-1/2 md:bottom-auto md:left-1/2 md:w-full md:max-w-lg md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-card md:pb-5"
        >
          <div className="mb-5 flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <Dialog.Title className="text-lg font-bold text-text">{title}</Dialog.Title>
              {description && (
                <Dialog.Description className="text-sm text-text-secondary">{description}</Dialog.Description>
              )}
            </div>
            <Dialog.Close
              aria-label={t('actions.close')}
              disabled={busy}
              className="-mt-2 -mr-2 flex size-11 shrink-0 items-center justify-center rounded-control text-text-secondary hover:bg-surface-alt"
            >
              <X aria-hidden className="size-5" strokeWidth={1.8} />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
