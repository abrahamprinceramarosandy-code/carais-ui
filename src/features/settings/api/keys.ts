import { QUERY_ROOTS } from '@/shared/api/query-roots';

export const settingsKeys = {
  all: QUERY_ROOTS.settings,
  company: () => [...settingsKeys.all, 'company'] as const,
  sequences: () => [...settingsKeys.all, 'document-sequences'] as const,
  team: () => [...settingsKeys.all, 'users'] as const,
  /** Toutes les conditions, désactivées comprises (les autres écrans n'ont que les actives). */
  paymentTerms: () => [...settingsKeys.all, 'payment-terms'] as const,
  reminderTemplates: () => [...settingsKeys.all, 'reminder-templates'] as const,
};
