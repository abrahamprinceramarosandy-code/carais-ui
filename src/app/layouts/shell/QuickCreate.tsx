import * as Dialog from '@radix-ui/react-dialog';
import { Plus, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { cn } from '@/shared/lib/cn';
import type { QuickAction } from '../quick-actions';

/** Bouton d'action rapide « + » (mobile seulement) et son panneau de choix. */
export function QuickCreate({ actions }: { actions: readonly QuickAction[] }) {
  const { t } = useTranslation();
  const online = useOnlineStatus();
  const row =
    'flex h-12 w-full items-center gap-3 rounded-control px-3 text-md text-text transition-colors hover:bg-surface-alt';

  return (
    <Dialog.Root>
      <Dialog.Trigger
        aria-label={t('quickCreate.open')}
        className="fixed right-4 bottom-above-nav z-30 flex size-15 items-center justify-center rounded-full bg-brand text-white shadow-overlay transition-colors hover:bg-brand-dark active:bg-brand-dark md:hidden"
      >
        <Plus aria-hidden className="size-6.5" strokeWidth={2.4} />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ink-deep/40" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-50 rounded-t-card bg-surface px-3 pt-3 pb-safe shadow-overlay"
        >
          <div className="flex items-center justify-between px-3 pb-2">
            <Dialog.Title className="text-base font-semibold text-text">
              {t('quickCreate.title')}
            </Dialog.Title>
            <Dialog.Close
              aria-label={t('actions.close')}
              className="flex size-11 items-center justify-center rounded-control text-text-secondary hover:bg-surface-alt"
            >
              <X aria-hidden className="size-5" strokeWidth={1.8} />
            </Dialog.Close>
          </div>
          <nav aria-label={t('quickCreate.title')} className="flex flex-col gap-0.5 pb-3">
            {actions.map(({ to, labelKey, icon: Icon }) =>
              online ? (
                <Dialog.Close key={to} asChild>
                  <Link to={to} className={row}>
                    <Icon aria-hidden className="size-5 text-text-secondary" strokeWidth={1.8} />
                    {t(labelKey)}
                  </Link>
                </Dialog.Close>
              ) : (
                // Hors connexion : création impossible, comme les boutons « Nouveau » des listes
                <span key={to} aria-disabled="true" className={cn(row, 'cursor-not-allowed opacity-60')}>
                  <Icon aria-hidden className="size-5 text-text-secondary" strokeWidth={1.8} />
                  {t(labelKey)}
                </span>
              ),
            )}
          </nav>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
