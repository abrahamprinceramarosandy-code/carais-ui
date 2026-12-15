import { LIST_PAGE_SIZE, readIsoDate, readPage } from '@/shared/lib/url-list';
import type { QuoteListQuery, QuoteStatus } from '../api/types';

/**
 * Filtre de statut de la liste. « Expiré » : l'API garde ces devis en `SENT` + `isExpired`, mais `status=EXPIRED`
 * les renvoie.
 */
export type QuoteStatusFilter = QuoteStatus | '';

export const STATUS_FILTERS = [
  '',
  'DRAFT',
  'SENT',
  'EXPIRED',
  'ACCEPTED',
  'REFUSED',
  'CONVERTED',
  'CANCELLED',
] as const satisfies readonly QuoteStatusFilter[];

export interface QuoteListState {
  q: string;
  page: number;
  status: QuoteStatusFilter;
  salesRepId: string;
  /** Période sur la date du devis, « AAAA-MM-JJ ». */
  from: string;
  to: string;
}

export const DEFAULT_QUOTE_STATE: QuoteListState = {
  q: '',
  page: 1,
  status: '',
  salesRepId: '',
  from: '',
  to: '',
};

// Paramètres d'URL en français : ?q=&page=&statut=&commercial=&du=&au=
const STATUS_TO_URL: Record<Exclude<QuoteStatusFilter, ''>, string> = {
  DRAFT: 'brouillon',
  SENT: 'envoye',
  EXPIRED: 'expire',
  ACCEPTED: 'accepte',
  REFUSED: 'refuse',
  CONVERTED: 'transforme',
  CANCELLED: 'annule',
};

export function parseQuoteParams(params: URLSearchParams): QuoteListState {
  const statusParam = params.get('statut');
  const status = STATUS_FILTERS.find((value) => value !== '' && STATUS_TO_URL[value] === statusParam) ?? '';
  return {
    q: params.get('q')?.trim() ?? '',
    page: readPage(params),
    status,
    salesRepId: params.get('commercial') ?? '',
    from: readIsoDate(params.get('du')),
    to: readIsoDate(params.get('au')),
  };
}

export function serializeQuoteParams(state: QuoteListState): URLSearchParams {
  const params = new URLSearchParams();
  if (state.q) params.set('q', state.q);
  if (state.page > 1) params.set('page', String(state.page));
  if (state.status) params.set('statut', STATUS_TO_URL[state.status]);
  if (state.salesRepId) params.set('commercial', state.salesRepId);
  if (state.from) params.set('du', state.from);
  if (state.to) params.set('au', state.to);
  return params;
}

export function toQuoteQuery(state: QuoteListState): QuoteListQuery {
  return {
    page: state.page,
    pageSize: LIST_PAGE_SIZE,
    ...(state.q ? { q: state.q } : {}),
    ...(state.status ? { status: state.status } : {}),
    ...(state.salesRepId ? { salesRepId: state.salesRepId } : {}),
    ...(state.from ? { from: state.from } : {}),
    ...(state.to ? { to: state.to } : {}),
  };
}

export function hasQuoteFilters(state: QuoteListState): boolean {
  return Boolean(state.q || state.status || state.salesRepId || state.from || state.to);
}
