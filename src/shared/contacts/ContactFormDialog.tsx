import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { applyFieldErrors } from '@/shared/api/form-errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';
import { TextField } from '@/shared/ui/TextField';
import { notify } from '@/shared/ui/toast';
import {
  CONTACT_FIELDS,
  type Contact,
  type ContactFormValues,
  type ContactInput,
  contactToFormValues,
  createContactSchema,
  toContactPayload,
} from './contact-schema';

/** Enregistre l'interlocuteur (contactId absent = création) ; lève une ApiError en cas d'échec. */
export type SaveContact = (contactId: string | undefined, body: ContactInput) => Promise<unknown>;

function ContactForm({
  contact,
  onSave,
  onDone,
}: {
  contact: Contact | null;
  onSave: SaveContact;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const schema = useMemo(() => createContactSchema(t), [t]);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(schema),
    defaultValues: contactToFormValues(contact),
  });

  const [formError, setFormError] = useState<string | null>(null);

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await onSave(contact?.id, toContactPayload(values));
      notify.success(t('contacts.saved'));
      onDone();
    } catch (error) {
      setFormError(applyFieldErrors(error, setError, CONTACT_FIELDS) ? null : getErrorMessage(error));
    }
  });

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-5">
      {formError && <Alert tone="danger">{formError}</Alert>}
      <TextField
        label={t('contacts.form.name')}
        autoComplete="off"
        error={errors.name?.message}
        {...register('name')}
      />
      <TextField
        label={t('contacts.form.position')}
        placeholder={t('contacts.form.positionPlaceholder')}
        autoComplete="off"
        error={errors.position?.message}
        {...register('position')}
      />
      <TextField
        label={t('contacts.form.phone')}
        type="tel"
        inputMode="tel"
        autoComplete="off"
        error={errors.phone?.message}
        {...register('phone')}
      />
      <TextField
        label={t('contacts.form.email')}
        type="email"
        inputMode="email"
        autoCapitalize="none"
        autoComplete="off"
        error={errors.email?.message}
        {...register('email')}
      />
      <div className="flex flex-col-reverse gap-2 md:flex-row md:justify-end">
        <Button variant="secondary" onClick={onDone} disabled={isSubmitting}>
          {t('contacts.form.cancel')}
        </Button>
        <Button type="submit" loading={isSubmitting} disabled={!online}>
          {t('contacts.form.save')}
        </Button>
      </div>
    </form>
  );
}

interface ContactFormDialogProps {
  /** null = nouvel interlocuteur. */
  contact: Contact | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: SaveContact;
}

/** Le formulaire est réinitialisé à chaque ouverture. */
export function ContactFormDialog({ contact, open, onOpenChange, onSave }: ContactFormDialogProps) {
  const { t } = useTranslation();
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={contact ? t('contacts.form.editTitle') : t('contacts.form.addTitle')}
    >
      {open && (
        <ContactForm
          key={contact?.id ?? 'new'}
          contact={contact}
          onSave={onSave}
          onDone={() => {
            onOpenChange(false);
          }}
        />
      )}
    </Modal>
  );
}
