import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import { unwrap, unwrapEmpty } from '@/shared/api/errors';
import { endSession, sessionKey, setSessionUser } from '@/shared/auth/session';
import type {
  AcceptInvitationInput,
  ChangePasswordInput,
  ForgotPasswordInput,
  LoginInput,
  RequestContactChangeInput,
  ResetPasswordInput,
  UpdateProfileInput,
  VerifyContactChangeInput,
  VerifyOtpInput,
} from './types';

/**
 * POST /auth/login. Si l'API répond « authenticated », la session est enregistrée
 * et la garde GuestOnly redirige ; « otp_required » est traité par l'écran.
 */
export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: LoginInput) => unwrap(api.POST('/api/v1/auth/login', { body })),
    onSuccess: async (response) => {
      if (response.status !== 'authenticated') return;
      if (response.user) setSessionUser(queryClient, response.user);
      else await queryClient.invalidateQueries({ queryKey: sessionKey });
    },
  });
}

export function useVerifyOtp() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: VerifyOtpInput) => unwrap(api.POST('/api/v1/auth/otp/verify', { body })),
    onSuccess: (user) => {
      setSessionUser(queryClient, user);
    },
  });
}

export function useResendOtp() {
  return useMutation({
    mutationFn: (challengeId: string) =>
      unwrap(api.POST('/api/v1/auth/otp/resend', { body: { challengeId } })),
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: (body: ForgotPasswordInput) => unwrap(api.POST('/api/v1/auth/password/forgot', { body })),
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: (body: ResetPasswordInput) => unwrapEmpty(api.POST('/api/v1/auth/password/reset', { body })),
  });
}

export function useAcceptInvitation() {
  return useMutation({
    mutationFn: (body: AcceptInvitationInput) =>
      unwrapEmpty(api.POST('/api/v1/auth/invitations/accept', { body })),
  });
}

/** PATCH /auth/me : nom et délai de déconnexion automatique (la session est mise à jour avec la réponse). */
export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateProfileInput) => unwrap(api.PATCH('/api/v1/auth/me', { body })),
    onSuccess: (user) => {
      setSessionUser(queryClient, user);
    },
  });
}

/** 204 : mot de passe changé, les autres sessions sont fermées (celle-ci reste ouverte). */
export function useChangePassword() {
  return useMutation({
    mutationFn: (body: ChangePasswordInput) => unwrapEmpty(api.POST('/api/v1/auth/me/password', { body })),
  });
}

/** Ferme toutes les sessions, y compris celle-ci, et oublie les appareils de confiance (code SMS redemandé). */
export function useLogoutAll() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => unwrapEmpty(api.POST('/api/v1/auth/logout-all')),
    onSuccess: () => {
      endSession(queryClient, 'logoutAll');
    },
  });
}

/**
 * Changement de téléphone ou d'e-mail de connexion : mot de passe actuel exigé, puis code envoyé sur la
 * nouvelle valeur. L'identifiant n'est remplacé qu'après le code.
 */
export function useRequestContactChange() {
  return useMutation({
    mutationFn: (body: RequestContactChangeInput) =>
      unwrap(api.POST('/api/v1/auth/me/contact-change', { body })),
  });
}

export function useResendContactChange() {
  return useMutation({
    mutationFn: (challengeId: string) =>
      unwrap(api.POST('/api/v1/auth/me/contact-change/resend', { body: { challengeId } })),
  });
}

export function useVerifyContactChange() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: VerifyContactChangeInput) =>
      unwrap(api.POST('/api/v1/auth/me/contact-change/verify', { body })),
    onSuccess: (user) => {
      setSessionUser(queryClient, user);
    },
  });
}
