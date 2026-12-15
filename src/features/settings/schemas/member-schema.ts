import type { TFunction } from 'i18next';
import { z } from 'zod';
import { ROLES } from '@/shared/auth/permissions';
import { formatPhone } from '@/shared/lib/format/phone';
import { isEmailOrEmpty, isPlausiblePhone } from '@/shared/lib/validation';
import type { CreateMemberInput, TeamMember, UpdateMemberInput } from '../api/types';

type T = TFunction<'settings'>;

/**
 * E-mail obligatoire : il reçoit les codes de connexion (l'API le refuse vide, à la création comme en modification).
 * Téléphone facultatif : second identifiant de connexion et envoi de l'invitation par WhatsApp.
 */
export function createMemberSchema(t: T) {
  return z.object({
    fullName: z.string().trim().min(1, t('validation.fullNameRequired')),
    email: z
      .string()
      .trim()
      .min(1, t('validation.emailRequired'))
      .refine(isEmailOrEmpty, t('validation.emailFormat')),
    phone: z
      .string()
      .trim()
      .refine((value) => value === '' || isPlausiblePhone(value), t('validation.phoneFormat')),
    role: z.enum(ROLES),
  });
}

export type MemberFormValues = z.infer<ReturnType<typeof createMemberSchema>>;

export const EMPTY_MEMBER: MemberFormValues = { fullName: '', email: '', phone: '', role: 'SALES' };

export function memberToFormValues(member: TeamMember): MemberFormValues {
  return {
    fullName: member.fullName,
    email: member.email ?? '',
    phone: member.phone ? formatPhone(member.phone, ' ') : '',
    role: member.role,
  };
}

export function toCreateMemberPayload(values: MemberFormValues): CreateMemberInput {
  return {
    fullName: values.fullName,
    email: values.email,
    role: values.role,
    ...(values.phone ? { phone: values.phone } : {}),
  };
}

/**
 * Le rôle se change dans la liste : la fenêtre ne modifie que le nom et les coordonnées. Un téléphone enregistré
 * puis vidé part à null (effacé) ; l'e-mail, lui, ne peut pas être effacé.
 */
export function toUpdateMemberPayload(
  member: Pick<TeamMember, 'phone'>,
  values: MemberFormValues,
): UpdateMemberInput {
  return {
    fullName: values.fullName,
    email: values.email,
    ...(values.phone ? { phone: values.phone } : member.phone ? { phone: null } : {}),
  };
}

export const MEMBER_FIELDS = [
  'fullName',
  'email',
  'phone',
  'role',
] as const satisfies readonly (keyof MemberFormValues)[];
