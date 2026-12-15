import type { TFunction } from 'i18next';
import { z } from 'zod';
import { PASSWORD_MIN_LENGTH } from '@/shared/lib/password-strength';
import { isEmailOrEmpty, isPlausiblePhone } from '@/shared/lib/validation';

type T = TFunction<'auth'>;

/** Code OTP : on retire espaces et tirets avant de valider les 6 chiffres. */
const digitsOnly = (value: string) => value.replace(/\D/g, '');

export function createLoginSchema(t: T) {
  return z.object({
    identifier: z.string().trim().min(1, t('validation.identifierRequired')),
    password: z.string().min(1, t('validation.passwordRequired')),
    rememberMe: z.boolean(),
  });
}

export function createOtpSchema(t: T) {
  return z.object({
    code: z
      .string()
      .transform(digitsOnly)
      .pipe(z.string().regex(/^\d{6}$/, t('validation.codeFormat'))),
    rememberDevice: z.boolean(),
  });
}

export function createForgotSchema(t: T) {
  return z.object({
    identifier: z.string().trim().min(1, t('validation.identifierRequired')),
  });
}

function newPasswordFields(t: T) {
  return {
    password: z.string().min(PASSWORD_MIN_LENGTH, t('validation.passwordMin')),
    confirmPassword: z.string(),
  };
}

function passwordsMatch(t: T) {
  return (values: { password: string; confirmPassword: string }, ctx: z.RefinementCtx) => {
    if (values.password !== values.confirmPassword) {
      ctx.addIssue({ code: 'custom', path: ['confirmPassword'], message: t('validation.passwordMismatch') });
    }
  };
}

export function createResetSchema(t: T) {
  return z
    .object({
      code: z
        .string()
        .transform(digitsOnly)
        .pipe(z.string().regex(/^\d{6}$/, t('validation.codeFormat'))),
      ...newPasswordFields(t),
    })
    .superRefine(passwordsMatch(t));
}

export function createNewPasswordSchema(t: T) {
  return z.object(newPasswordFields(t)).superRefine(passwordsMatch(t));
}

export function createChangePasswordSchema(t: T) {
  return z
    .object({
      currentPassword: z.string().min(1, t('validation.currentPasswordRequired')),
      ...newPasswordFields(t),
    })
    .superRefine(passwordsMatch(t));
}

export function createProfileSchema(t: T) {
  return z.object({
    fullName: z.string().trim().min(1, t('validation.fullNameRequired')),
  });
}

export type LoginValues = z.infer<ReturnType<typeof createLoginSchema>>;
export type OtpFormInput = z.input<ReturnType<typeof createOtpSchema>>;
export type OtpValues = z.output<ReturnType<typeof createOtpSchema>>;
export type ForgotValues = z.infer<ReturnType<typeof createForgotSchema>>;
export type ResetFormInput = z.input<ReturnType<typeof createResetSchema>>;
export type ResetValues = z.output<ReturnType<typeof createResetSchema>>;
export type NewPasswordValues = z.infer<ReturnType<typeof createNewPasswordSchema>>;
export type ChangePasswordValues = z.infer<ReturnType<typeof createChangePasswordSchema>>;
export type ProfileValues = z.infer<ReturnType<typeof createProfileSchema>>;

export type ContactField = 'phone' | 'email';

/** Nouveau téléphone ou nouvel e-mail de connexion : le code part sur la nouvelle valeur. */
export function createContactChangeSchema(t: T, field: ContactField) {
  const isValid = (value: string) => (field === 'phone' ? isPlausiblePhone(value) : isEmailOrEmpty(value));
  return z.object({
    value: z
      .string()
      .trim()
      .min(1, field === 'phone' ? t('validation.phoneRequired') : t('validation.emailRequired'))
      .refine(
        (value) => value === '' || isValid(value),
        field === 'phone' ? t('validation.phoneFormat') : t('validation.emailFormat'),
      ),
    currentPassword: z.string().min(1, t('validation.currentPasswordRequired')),
  });
}

export type ContactChangeValues = z.infer<ReturnType<typeof createContactChangeSchema>>;

export function createCodeSchema(t: T) {
  return z.object({
    code: z
      .string()
      .transform(digitsOnly)
      .pipe(z.string().regex(/^\d{6}$/, t('validation.codeFormat'))),
  });
}

export type CodeFormInput = z.input<ReturnType<typeof createCodeSchema>>;
export type CodeValues = z.output<ReturnType<typeof createCodeSchema>>;
