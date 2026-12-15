import { useQuery } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import { unwrap } from '@/shared/api/errors';
import { settingsKeys } from './keys';

export function useCompany() {
  return useQuery({
    queryKey: settingsKeys.company(),
    queryFn: ({ signal }) => unwrap(api.GET('/api/v1/company', { signal })),
  });
}

export function useDocumentSequences() {
  return useQuery({
    queryKey: settingsKeys.sequences(),
    queryFn: ({ signal }) => unwrap(api.GET('/api/v1/company/document-sequences', { signal })),
  });
}

/** GET /users : liste complète (non paginée), réservée à l'administrateur. */
export function useTeam() {
  return useQuery({
    queryKey: settingsKeys.team(),
    queryFn: ({ signal }) => unwrap(api.GET('/api/v1/users', { signal })),
  });
}

export function useAllPaymentTerms() {
  return useQuery({
    queryKey: settingsKeys.paymentTerms(),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/payment-terms', { params: { query: { includeInactive: true } }, signal })),
  });
}

/** Modèles de relance (triés par jours de retard), actifs et désactivés. */
export function useReminderTemplates() {
  return useQuery({
    queryKey: settingsKeys.reminderTemplates(),
    queryFn: ({ signal }) => unwrap(api.GET('/api/v1/reminder-templates', { signal })),
  });
}
