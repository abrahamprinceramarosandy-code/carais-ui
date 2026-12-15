import { LIST_PAGE_SIZE, readPage } from '@/shared/lib/url-list';
import { UNPAID_INVOICE_STATUSES } from '@/shared/ui/status/sales-status';
import type { CollectionCustomerQuery, CollectionSort, OverdueInvoiceQuery } from '../api/types';

/**
 * Vue de la liste. Factures impayées (maquette 04) : en retard (défaut), à venir (pas encore échues) ou toutes ;
 * par client : clients en retard, ou tous les clients qui doivent de l'argent.
 */
export type CollectionTab = 'invoices' | 'upcoming' | 'unpaid' | 'overdue' | 'all';

export const INVOICE_TABS = ['invoices', 'upcoming', 'unpaid'] as const satisfies readonly CollectionTab[];
export const CUSTOMER_TABS = ['overdue', 'all'] as const satisfies readonly CollectionTab[];

/** Vue par facture (les autres listent des clients). */
export function isInvoiceTab(tab: CollectionTab): boolean {
  return INVOICE_TABS.some((value) => value === tab);
}

const TAB_TO_URL: Record<Exclude<CollectionTab, 'invoices'>, string> = {
  upcoming: 'a-venir',
  unpaid: 'impayees',
  overdue: 'clients',
  all: 'tous',
};
const TAB_KEYS = Object.keys(TAB_TO_URL).filter((key): key is keyof typeof TAB_TO_URL =>
  Object.hasOwn(TAB_TO_URL, key),
);

/**
 * Tranches de retard du cahier (§6.7). Factures : tranche exacte (minDaysOverdue + maxDaysOverdue) ; clients : retard
 * minimum seulement (l'API ne connaît pas de maximum par client).
 */
export const AGING_FILTERS = ['', '1', '31', '61', '91'] as const;
export type AgingFilter = (typeof AGING_FILTERS)[number];

const AGING_MAX: Record<Exclude<AgingFilter, ''>, number | null> = {
  '1': 30,
  '31': 60,
  '61': 90,
  '91': null,
};

export const SORTS = [
  'overdueAmount',
  'balance',
  'daysOverdue',
  'lastActionDate',
  'nextActionDate',
  'name',
] as const satisfies readonly CollectionSort[];

export interface CollectionListState {
  q: string;
  page: number;
  tab: CollectionTab;
  aging: AgingFilter;
  salesRepId: string;
  sort: CollectionSort;
  order: 'asc' | 'desc';
  /** Client ouvert dans le panneau de droite (?client=). */
  client: string;
  /** Facture à relancer, choisie d'avance dans le panneau (?facture=). */
  invoice: string;
}

export const DEFAULT_COLLECTION_STATE: CollectionListState = {
  q: '',
  page: 1,
  tab: 'invoices',
  aging: '',
  salesRepId: '',
  sort: 'overdueAmount',
  order: 'desc',
  client: '',
  invoice: '',
};

// ?q=&page=&vue=a-venir|impayees|clients|tous&retard=31&commercial=&tri=retard&ordre=asc&client=&facture=
const SORT_TO_URL: Record<CollectionSort, string> = {
  overdueAmount: 'en-retard',
  balance: 'reste-du',
  daysOverdue: 'jours',
  lastActionDate: 'derniere-action',
  nextActionDate: 'prochaine-action',
  name: 'nom',
};

export function parseCollectionParams(params: URLSearchParams): CollectionListState {
  const aging = AGING_FILTERS.find((value) => value !== '' && value === params.get('retard')) ?? '';
  const sort =
    SORTS.find((value) => SORT_TO_URL[value] === params.get('tri')) ?? DEFAULT_COLLECTION_STATE.sort;
  const order = params.get('ordre');
  return {
    q: params.get('q')?.trim() ?? '',
    page: readPage(params),
    tab: TAB_KEYS.find((tab) => TAB_TO_URL[tab] === params.get('vue')) ?? 'invoices',
    aging,
    salesRepId: params.get('commercial') ?? '',
    sort,
    order: order === 'asc' || order === 'desc' ? order : DEFAULT_COLLECTION_STATE.order,
    client: params.get('client') ?? '',
    invoice: params.get('facture') ?? '',
  };
}

export function serializeCollectionParams(state: CollectionListState): URLSearchParams {
  const params = new URLSearchParams();
  if (state.q) params.set('q', state.q);
  if (state.page > 1) params.set('page', String(state.page));
  if (state.tab !== 'invoices') params.set('vue', TAB_TO_URL[state.tab]);
  if (state.aging) params.set('retard', state.aging);
  if (state.salesRepId) params.set('commercial', state.salesRepId);
  if (state.sort !== DEFAULT_COLLECTION_STATE.sort) params.set('tri', SORT_TO_URL[state.sort]);
  if (state.order !== DEFAULT_COLLECTION_STATE.order) params.set('ordre', state.order);
  if (state.client) params.set('client', state.client);
  if (state.client && state.invoice) params.set('facture', state.invoice);
  return params;
}

/** Filtre de facture de chaque vue : en retard (`overdue=true`), à venir (`overdue=false`) ou toutes les impayées. */
function invoiceFilter(tab: CollectionTab): Pick<OverdueInvoiceQuery, 'overdue' | 'status'> {
  if (tab === 'upcoming') return { overdue: false };
  if (tab === 'unpaid') return { status: [...UNPAID_INVOICE_STATUSES] };
  return { overdue: true };
}

/**
 * Factures de la vue affichée. La tranche de retard (exacte) ne vaut que pour les factures en retard. L'API ne trie
 * pas cette liste (« sort » refusé).
 */
export function toInvoiceQuery(state: CollectionListState): OverdueInvoiceQuery {
  const aging = state.tab === 'invoices' ? state.aging : '';
  const max = aging ? AGING_MAX[aging] : null;
  return {
    page: state.page,
    pageSize: LIST_PAGE_SIZE,
    ...invoiceFilter(state.tab),
    ...(state.q ? { q: state.q } : {}),
    ...(aging ? { minDaysOverdue: Number(aging) } : {}),
    ...(max !== null ? { maxDaysOverdue: max } : {}),
    ...(state.salesRepId ? { salesRepId: state.salesRepId } : {}),
  };
}

/** « Tous les clients qui doivent » : overdueOnly=false ; une tranche implique un retard (minDaysOverdue). */
export function toCollectionQuery(state: CollectionListState): CollectionCustomerQuery {
  return {
    page: state.page,
    pageSize: LIST_PAGE_SIZE,
    overdueOnly: state.tab === 'overdue' || state.aging !== '',
    sort: state.sort,
    order: state.order,
    ...(state.q ? { q: state.q } : {}),
    ...(state.aging ? { minDaysOverdue: Number(state.aging) } : {}),
    ...(state.salesRepId ? { salesRepId: state.salesRepId } : {}),
  };
}

export function hasCollectionFilters(state: CollectionListState): boolean {
  return Boolean(state.q || state.aging || state.salesRepId);
}
