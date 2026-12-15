import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import { QUERY_ROOTS } from '@/shared/api/query-roots';
import { unwrap, unwrapEmpty } from '@/shared/api/errors';
import { sessionKey } from '@/shared/auth/session';
import { referenceKeys } from '@/shared/reference/queries';
import { settingsKeys } from './keys';
import type {
  Company,
  CreateMemberInput,
  CreatePaymentTermInput,
  CreateReminderTemplateInput,
  DocumentType,
  ReferenceKind,
  TeamMember,
  UpdateCompanyInput,
  UpdateMemberInput,
  UpdatePaymentTermInput,
  UpdateReminderTemplateInput,
  UpdateSequenceInput,
} from './types';

/**
 * PATCH /company. Le nom et l'assujettissement à la TVA figurent aussi dans GET /auth/me
 * (barre du haut, devis, factures) : la session est rechargée.
 */
export function useUpdateCompany() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateCompanyInput) => unwrap(api.PATCH('/api/v1/company', { body })),
    onSuccess: async (company) => {
      queryClient.setQueryData(settingsKeys.company(), company);
      // Réglages lus par les autres modules (TVA par défaut, moyens de paiement à l'encaissement)
      queryClient.setQueryData(referenceKeys.company, company);
      await queryClient.invalidateQueries({ queryKey: sessionKey });
    },
  });
}

/** Logo envoyé ou retiré : la réponse est l'entreprise à jour (`logoUrl` relatif, versionné). */
function useCompanyCache() {
  const queryClient = useQueryClient();
  return async (company: Company) => {
    queryClient.setQueryData(settingsKeys.company(), company);
    await queryClient.invalidateQueries({ queryKey: sessionKey });
  };
}

export function useUploadCompanyLogo() {
  const cache = useCompanyCache();
  return useMutation({
    mutationFn: (file: File) =>
      unwrap(
        api.POST('/api/v1/company/logo', {
          // Envoi multipart : le corps typé (`file` en chaîne binaire dans la spec) est remplacé par le FormData
          body: { file: file.name },
          bodySerializer: () => {
            const data = new FormData();
            data.append('file', file);
            return data;
          },
        }),
      ),
    onSuccess: cache,
  });
}

export function useDeleteCompanyLogo() {
  const cache = useCompanyCache();
  return useMutation({
    mutationFn: () => unwrap(api.DELETE('/api/v1/company/logo')),
    onSuccess: cache,
  });
}

export function useUpdateSequence(type: DocumentType) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateSequenceInput) =>
      unwrap(api.PATCH('/api/v1/company/document-sequences/{type}', { params: { path: { type } }, body })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: settingsKeys.sequences() }),
  });
}

/** L'équipe alimente aussi la liste des commerciaux (clients). */
function useTeamCache() {
  const queryClient = useQueryClient();
  return async (member?: TeamMember) => {
    if (member) {
      queryClient.setQueryData<TeamMember[]>(settingsKeys.team(), (members) =>
        members?.map((current) => (current.id === member.id ? member : current)),
      );
    }
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: settingsKeys.team() }),
      queryClient.invalidateQueries({ queryKey: referenceKeys.salesReps }),
    ]);
  };
}

/** POST /users : renvoie l'utilisateur et le lien d'invitation (à envoyer par WhatsApp ou à copier). */
export function useCreateMember() {
  const refresh = useTeamCache();
  return useMutation({
    mutationFn: (body: CreateMemberInput) => unwrap(api.POST('/api/v1/users', { body })),
    onSuccess: () => refresh(),
  });
}

/** PATCH /users/{id} : coordonnées, rôle, désactivation (422 pour le dernier administrateur). */
export function useUpdateMember() {
  const refresh = useTeamCache();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdateMemberInput }) =>
      unwrap(api.PATCH('/api/v1/users/{id}', { params: { path: { id } }, body })),
    onSuccess: (member) => refresh(member),
  });
}

/** Nouveau lien : invitation perdue, ou mot de passe oublié par un membre. */
export function useReinviteMember() {
  const refresh = useTeamCache();
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(api.POST('/api/v1/users/{id}/invitation', { params: { path: { id } } })),
    onSuccess: () => refresh(),
  });
}

function usePaymentTermsRefresh() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: settingsKeys.paymentTerms() }),
      queryClient.invalidateQueries({ queryKey: referenceKeys.paymentTerms }),
    ]);
}

export function useCreatePaymentTerm() {
  const refresh = usePaymentTermsRefresh();
  return useMutation({
    mutationFn: (body: CreatePaymentTermInput) => unwrap(api.POST('/api/v1/payment-terms', { body })),
    onSuccess: () => refresh(),
  });
}

/** Une seule condition par défaut : en choisir une retire ce rôle à l'ancienne (côté API). */
export function useUpdatePaymentTerm() {
  const refresh = usePaymentTermsRefresh();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdatePaymentTermInput }) =>
      unwrap(api.PATCH('/api/v1/payment-terms/{id}', { params: { path: { id } }, body })),
    onSuccess: () => refresh(),
  });
}

const REFERENCE_QUERY_KEYS = {
  categories: referenceKeys.categories,
  units: referenceKeys.units,
} as const satisfies Record<ReferenceKind, readonly string[]>;

/**
 * Création ou modification d'une catégorie de produits ou d'une unité (422 si le nom existe déjà).
 * Unité : `allowDecimals` (false = quantités entières seulement, refusées en 422 partout sinon).
 */
export function useSaveReferenceItem(kind: ReferenceKind) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name, allowDecimals }: { id?: string; name: string; allowDecimals: boolean }) => {
      if (kind === 'categories') {
        const body = { name };
        return id
          ? unwrap(api.PATCH('/api/v1/product-categories/{id}', { params: { path: { id } }, body }))
          : unwrap(api.POST('/api/v1/product-categories', { body }));
      }
      const body = { name, allowDecimals };
      return id
        ? unwrap(api.PATCH('/api/v1/units/{id}', { params: { path: { id } }, body }))
        : unwrap(api.POST('/api/v1/units', { body }));
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: REFERENCE_QUERY_KEYS[kind] }),
  });
}

/** Suppression refusée (422) tant que des produits l'utilisent. */
export function useDeleteReferenceItem(kind: ReferenceKind) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      kind === 'categories'
        ? unwrapEmpty(api.DELETE('/api/v1/product-categories/{id}', { params: { path: { id } } }))
        : unwrapEmpty(api.DELETE('/api/v1/units/{id}', { params: { path: { id } } })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: REFERENCE_QUERY_KEYS[kind] }),
  });
}

/** Un modèle change les messages proposés au recouvrement (racine « collections », sans import de la feature). */
function useReminderTemplatesRefresh() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: settingsKeys.reminderTemplates() }),
      queryClient.invalidateQueries({ queryKey: QUERY_ROOTS.collections }),
    ]);
}

/** 422 si le nom existe déjà ou si le texte contient une variable inconnue. */
export function useSaveReminderTemplate() {
  const refresh = useReminderTemplatesRefresh();
  return useMutation({
    mutationFn: (
      input:
        { id: string; body: UpdateReminderTemplateInput } | { id: null; body: CreateReminderTemplateInput },
    ) =>
      input.id === null
        ? unwrap(api.POST('/api/v1/reminder-templates', { body: input.body }))
        : unwrap(
            api.PATCH('/api/v1/reminder-templates/{id}', {
              params: { path: { id: input.id } },
              body: input.body,
            }),
          ),
    onSuccess: () => refresh(),
  });
}

/** Les relances déjà envoyées gardent leur texte (règle de l'API). */
export function useDeleteReminderTemplate() {
  const refresh = useReminderTemplatesRefresh();
  return useMutation({
    mutationFn: (id: string) =>
      unwrapEmpty(api.DELETE('/api/v1/reminder-templates/{id}', { params: { path: { id } } })),
    onSuccess: () => refresh(),
  });
}
