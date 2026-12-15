import { QUERY_ROOTS } from '@/shared/api/query-roots';
import type { CustomerListQuery, CustomerTimelineQuery } from './types';

export const customerKeys = {
  all: QUERY_ROOTS.customers,
  lists: () => [...customerKeys.all, 'list'] as const,
  list: (query: CustomerListQuery) => [...customerKeys.lists(), query] as const,
  detail: (id: string) => [...customerKeys.all, 'detail', id] as const,
  timeline: (id: string, query: CustomerTimelineQuery) =>
    [...customerKeys.all, 'timeline', id, query] as const,
};
