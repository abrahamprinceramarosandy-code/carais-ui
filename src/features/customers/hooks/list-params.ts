import { fromUrl, LIST_PAGE_SIZE, readPage, type SortOrder } from '@/shared/lib/url-list';
import type { CustomerListQuery, CustomerSort } from '../api/types';

export type StatusFilter = 'active' | 'inactive' | 'all';
export interface CustomerListState {
  q: string;
  page: number;
  sort: CustomerSort;
  order: SortOrder;
  salesRepId: string;
  city: string;
  withBalance: boolean;
  overdue: boolean;
  /** Au-delà du plafond d'encours (creditStatus=OVER). */
  overLimit: boolean;
  status: StatusFilter;
}

export const DEFAULT_STATE: CustomerListState = {
  q: '',
  page: 1,
  sort: 'name',
  order: 'asc',
  salesRepId: '',
  city: '',
  withBalance: false,
  overdue: false,
  overLimit: false,
  status: 'active',
};

/** Filtres remis à zéro (« Effacer les filtres ») ; le tri est conservé. */
export const CLEARED_FILTERS = {
  q: '',
  salesRepId: '',
  city: '',
  withBalance: false,
  overdue: false,
  overLimit: false,
  status: DEFAULT_STATE.status,
} satisfies Partial<CustomerListState>;

// Paramètres d'URL en français :
// ?q=&page=&tri=nom|telephone|ville|encours|retard|recent|commercial|statut|plafond&ordre=&commercial=&ville=&encours=1&retard=1&plafond=1&statut=
const SORT_TO_URL: Record<CustomerSort, string> = {
  name: 'nom',
  phone: 'telephone',
  city: 'ville',
  balance: 'encours',
  overdueAmount: 'retard',
  createdAt: 'recent',
  salesRep: 'commercial',
  status: 'statut',
  creditStatus: 'plafond',
};
const STATUS_TO_URL: Record<StatusFilter, string> = { active: 'actifs', inactive: 'inactifs', all: 'tous' };

const SORTS: readonly CustomerSort[] = [
  'name',
  'phone',
  'city',
  'balance',
  'overdueAmount',
  'createdAt',
  'salesRep',
  'status',
  'creditStatus',
];

/** Tri accepté par l'API (en-têtes cliquables du tableau). */
export function isCustomerSort(key: string): key is CustomerSort {
  return SORTS.some((sort) => sort === key);
}

export function parseListParams(params: URLSearchParams): CustomerListState {
  return {
    q: params.get('q')?.trim() ?? '',
    page: readPage(params),
    sort: fromUrl(SORT_TO_URL, params.get('tri'), DEFAULT_STATE.sort),
    order: params.get('ordre') === 'desc' ? 'desc' : 'asc',
    salesRepId: params.get('commercial') ?? '',
    city: params.get('ville')?.trim() ?? '',
    withBalance: params.get('encours') === '1',
    overdue: params.get('retard') === '1',
    overLimit: params.get('plafond') === '1',
    status: fromUrl(STATUS_TO_URL, params.get('statut'), DEFAULT_STATE.status),
  };
}

/** N'écrit que ce qui diffère des valeurs par défaut (URL courte). */
export function serializeListParams(state: CustomerListState): URLSearchParams {
  const params = new URLSearchParams();
  if (state.q) params.set('q', state.q);
  if (state.page > 1) params.set('page', String(state.page));
  if (state.sort !== DEFAULT_STATE.sort) params.set('tri', SORT_TO_URL[state.sort]);
  if (state.order !== DEFAULT_STATE.order) params.set('ordre', state.order);
  if (state.salesRepId) params.set('commercial', state.salesRepId);
  if (state.city) params.set('ville', state.city);
  if (state.withBalance) params.set('encours', '1');
  if (state.overdue) params.set('retard', '1');
  if (state.overLimit) params.set('plafond', '1');
  if (state.status !== DEFAULT_STATE.status) params.set('statut', STATUS_TO_URL[state.status]);
  return params;
}

/** Requête GET /customers correspondant à l'état (champs vides non envoyés). */
export function toApiQuery(state: CustomerListState): CustomerListQuery {
  const query: CustomerListQuery = {
    page: state.page,
    pageSize: LIST_PAGE_SIZE,
    sort: state.sort,
    order: state.order,
  };
  if (state.q) query.q = state.q;
  if (state.salesRepId) query.salesRepId = state.salesRepId;
  if (state.city) query.city = state.city;
  if (state.withBalance) query.withBalance = true;
  if (state.overdue) query.overdue = true;
  if (state.overLimit) query.creditStatus = 'OVER';
  if (state.status !== 'all') query.isActive = state.status === 'active';
  return query;
}

export function hasActiveFilters(state: CustomerListState): boolean {
  return (
    state.q !== '' ||
    state.salesRepId !== '' ||
    state.city !== '' ||
    state.withBalance ||
    state.overdue ||
    state.overLimit ||
    state.status !== DEFAULT_STATE.status
  );
}
