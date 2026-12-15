import { useTranslation } from 'react-i18next';
import type { Contact } from '@/shared/contacts/contact-schema';
import { ContactList } from '@/shared/contacts/ContactList';
import { useDeleteContact, useSaveContact } from '../api/mutations';

interface CustomerContactsTabProps {
  customerId: string;
  contacts: readonly Contact[];
  canEdit: boolean;
}

export function CustomerContactsTab({ customerId, contacts, canEdit }: CustomerContactsTabProps) {
  const { t } = useTranslation('customers');
  const save = useSaveContact(customerId);
  const remove = useDeleteContact(customerId);
  return (
    <ContactList
      contacts={contacts}
      canEdit={canEdit}
      onSave={(contactId, body) => save.mutateAsync({ contactId, body })}
      remove={remove}
      emptyDescription={t('contacts.emptyDescription')}
      deleteMessage={(name) => t('contacts.deleteMessage', { name })}
    />
  );
}
