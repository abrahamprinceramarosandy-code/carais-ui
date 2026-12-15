import { QUERY_ROOTS } from '@/shared/api/query-roots';

export const authKeys = {
  all: QUERY_ROOTS.auth,
  invitation: (token: string) => [...authKeys.all, 'invitation', token] as const,
};
