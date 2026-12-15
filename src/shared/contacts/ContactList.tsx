import { Mail, Pencil, Phone, Plus, Trash2, UsersRound } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { formatPhone, phoneHref } from '@/shared/lib/format/phone';
import { Button } from '@/shared/ui/Button';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { EmptyState } from '@/shared/ui/EmptyState';
import { notify } from '@/shared/ui/toast';
import type { Contact } from './contact-schema';
import { ContactFormDialog, type SaveContact } from './ContactFormDialog';

interface ContactListProps {
  contacts: readonly Contact[];
  canEdit: boolean;
  onSave: SaveContact;
  /** Suppression (mutation de la feature) : `pending` et `error` alimentent la confirmation. */
  remove: {
    mutate: (contactId: string, options: { onSuccess: () => void }) => void;
    reset: () => void;
    isPending: boolean;
    error: unknown;
  };
  /** Textes propres au client ou au fournisseur. */
  emptyDescription: string;
  deleteMessage: (name: string) => string;
}

/** Interlocuteurs d'un client ou d'un fournisseur : liste, ajout, modification, suppression confirmée. */
export function ContactList({
  contacts,
  canEdit,
  onSave,
  remove,
  emptyDescription,
  deleteMessage,
}: ContactListProps) {
  const { t } = useTranslation();
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const [editing, setEditing] = useState<{ open: boolean; contact: Contact | null }>({
    open: false,
    contact: null,
  });
  const [deleting, setDeleting] = useState<Contact | null>(null);

  const addButton = canEdit ? (
    <Button
      variant="secondary"
      size="sm"
      disabled={!online}
      onClick={() => {
        setEditing({ open: true, contact: null });
      }}
    >
      <Plus aria-hidden className="size-4" strokeWidth={2} />
      {t('contacts.add')}
    </Button>
  ) : undefined;

  return (
    <div>
      {contacts.length === 0 ? (
        <EmptyState
          icon={UsersRound}
          title={t('contacts.emptyTitle')}
          description={emptyDescription}
          action={addButton}
        />
      ) : (
        <>
          {canEdit && <div className="flex justify-end px-4 pt-4 md:px-6">{addButton}</div>}
          <ul className="divide-y divide-border-subtle">
            {contacts.map((contact) => (
              <li key={contact.id} className="flex items-start justify-between gap-4 px-4 py-4 md:px-6">
                <div className="flex min-w-0 flex-col gap-1">
                  <p className="font-semibold text-text">{contact.name}</p>
                  {contact.position && <p className="text-sm text-text-secondary">{contact.position}</p>}
                  <div className="flex flex-wrap gap-x-5">
                    {contact.phone && (
                      <a
                        href={phoneHref(contact.phone)}
                        className="inline-flex min-h-11 items-center gap-1.5 text-sm text-text hover:text-brand"
                      >
                        <Phone aria-hidden className="size-4 text-text-secondary" strokeWidth={1.8} />
                        <span className="tabular-nums">{formatPhone(contact.phone)}</span>
                      </a>
                    )}
                    {contact.email && (
                      <a
                        href={`mailto:${contact.email}`}
                        className="inline-flex min-h-11 min-w-0 items-center gap-1.5 text-sm text-text hover:text-brand"
                      >
                        <Mail aria-hidden className="size-4 shrink-0 text-text-secondary" strokeWidth={1.8} />
                        <span className="truncate">{contact.email}</span>
                      </a>
                    )}
                  </div>
                </div>
                {canEdit && (
                  <div className="flex shrink-0 gap-1">
                    <Button
                      variant="ghost"
                      size="iconSm"
                      aria-label={t('contacts.editLabel', { name: contact.name })}
                      disabled={!online}
                      onClick={() => {
                        setEditing({ open: true, contact });
                      }}
                    >
                      <Pencil aria-hidden className="size-4.5" strokeWidth={1.8} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="iconSm"
                      className="hover:text-danger-fg"
                      aria-label={t('contacts.deleteLabel', { name: contact.name })}
                      disabled={!online}
                      onClick={() => {
                        remove.reset();
                        setDeleting(contact);
                      }}
                    >
                      <Trash2 aria-hidden className="size-4.5" strokeWidth={1.8} />
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}

      <ContactFormDialog
        onSave={onSave}
        contact={editing.contact}
        open={editing.open}
        onOpenChange={(open) => {
          setEditing((current) => ({ ...current, open }));
        }}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title={t('contacts.deleteConfirm.title')}
        message={deleteMessage(deleting?.name ?? '')}
        confirmLabel={t('contacts.deleteConfirm.confirm')}
        tone="danger"
        pending={remove.isPending}
        error={remove.error ? getErrorMessage(remove.error) : null}
        onConfirm={() => {
          if (!deleting) return;
          remove.mutate(deleting.id, {
            onSuccess: () => {
              notify.success(t('contacts.deleted'));
              setDeleting(null);
            },
          });
        }}
      />
    </div>
  );
}
