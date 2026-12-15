import type { TFunction } from 'i18next';
import { z } from 'zod';
import type { components } from '@/shared/api/schema';
import { formatPhone } from '@/shared/lib/format/phone';
import { isPlausiblePhone } from '@/shared/lib/validation';

/** Interlocuteur d'un client ou d'un fournisseur : même forme dans l'API. */
export type Contact = components['schemas']['CustomerContactDto'];
export type ContactInput = components['schemas']['CustomerContactInputDto'];

/** Un interlocuteur se joint : téléphone ou e-mail obligatoire (règle de l'API, message sous le téléphone). */
export function createContactSchema(t: TFunction) {
  return z
    .object({
      name: z.string().trim().min(1, t('contacts.validation.nameRequired')),
      position: z.string().trim(),
      phone: z
        .string()
        .trim()
        .refine((value) => value === '' || isPlausiblePhone(value), t('contacts.validation.phoneFormat')),
      email: z
        .string()
        .trim()
        .refine(
          (value) => value === '' || z.email().safeParse(value).success,
          t('contacts.validation.emailFormat'),
        ),
    })
    .refine((values) => values.phone !== '' || values.email !== '', {
      path: ['phone'],
      message: t('contacts.validation.phoneOrEmail'),
      // Aussi quand le nom manque : toutes les erreurs du formulaire s'affichent d'un coup
      when: () => true,
    });
}

export type ContactFormValues = z.infer<ReturnType<typeof createContactSchema>>;

export const CONTACT_FIELDS = ['name', 'position', 'phone', 'email'] as const;

export function contactToFormValues(contact: Contact | null): ContactFormValues {
  return {
    name: contact?.name ?? '',
    position: contact?.position ?? '',
    phone: contact?.phone ? formatPhone(contact.phone, ' ') : '',
    email: contact?.email ?? '',
  };
}

export function toContactPayload(values: ContactFormValues): ContactInput {
  const orNull = (value: string) => (value === '' ? null : value);
  return {
    name: values.name,
    position: orNull(values.position),
    phone: orNull(values.phone),
    email: orNull(values.email),
  };
}
