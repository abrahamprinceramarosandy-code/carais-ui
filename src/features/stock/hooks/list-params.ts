import { fromUrl, LIST_PAGE_SIZE, readPage, type SortOrder } from '@/shared/lib/url-list';
import type {
  InventoryListQuery,
  InventoryStatus,
  MovementListQuery,
  MovementType,
  ProductListQuery,
  ProductSort,
} from '../api/types';

/** DORMANT : sans vente depuis `company.dormantDays` jours (filtre `dormant=true` de l'API, pas un état de stock). */
export type StockFilter = 'all' | 'TO_ORDER' | 'OUT' | 'DORMANT';
export type StatusFilter = 'active' | 'inactive' | 'all';

// Produits

export interface ProductListState {
  q: string;
  page: number;
  sort: ProductSort;
  order: SortOrder;
  stock: StockFilter;
  categoryId: string;
  status: StatusFilter;
}

export const DEFAULT_PRODUCT_STATE: ProductListState = {
  q: '',
  page: 1,
  sort: 'name',
  order: 'asc',
  stock: 'all',
  categoryId: '',
  status: 'active',
};

export const CLEARED_PRODUCT_FILTERS = {
  q: '',
  stock: 'all',
  categoryId: '',
  status: 'active',
} satisfies Partial<ProductListState>;

// ?q=&page=&tri=nom|reference|stock|etat|prix-vente|prix-achat|recent&ordre=&etat=a-commander|rupture&categorie=&statut=
const SORTS: readonly ProductSort[] = [
  'name',
  'reference',
  'stockQuantity',
  'stockStatus',
  'salePrice',
  'purchasePrice',
  'createdAt',
];

/** Tri accepté par l'API (en-têtes cliquables du tableau). */
export function isProductSort(key: string): key is ProductSort {
  return SORTS.some((sort) => sort === key);
}

const SORT_TO_URL: Record<ProductSort, string> = {
  name: 'nom',
  reference: 'reference',
  stockQuantity: 'stock',
  stockStatus: 'etat',
  salePrice: 'prix-vente',
  purchasePrice: 'prix-achat',
  createdAt: 'recent',
};
const STOCK_TO_URL: Record<StockFilter, string> = {
  all: 'tous',
  TO_ORDER: 'a-commander',
  OUT: 'rupture',
  DORMANT: 'dormants',
};
const STATUS_TO_URL: Record<StatusFilter, string> = { active: 'actifs', inactive: 'inactifs', all: 'tous' };

export function parseProductParams(params: URLSearchParams): ProductListState {
  return {
    q: params.get('q')?.trim() ?? '',
    page: readPage(params),
    sort: fromUrl(SORT_TO_URL, params.get('tri'), DEFAULT_PRODUCT_STATE.sort),
    order: params.get('ordre') === 'desc' ? 'desc' : 'asc',
    stock: fromUrl(STOCK_TO_URL, params.get('etat'), DEFAULT_PRODUCT_STATE.stock),
    categoryId: params.get('categorie') ?? '',
    status: fromUrl(STATUS_TO_URL, params.get('statut'), DEFAULT_PRODUCT_STATE.status),
  };
}

export function serializeProductParams(state: ProductListState): URLSearchParams {
  const params = new URLSearchParams();
  if (state.q) params.set('q', state.q);
  if (state.page > 1) params.set('page', String(state.page));
  if (state.sort !== DEFAULT_PRODUCT_STATE.sort) params.set('tri', SORT_TO_URL[state.sort]);
  if (state.order !== DEFAULT_PRODUCT_STATE.order) params.set('ordre', state.order);
  if (state.stock !== DEFAULT_PRODUCT_STATE.stock) params.set('etat', STOCK_TO_URL[state.stock]);
  if (state.categoryId) params.set('categorie', state.categoryId);
  if (state.status !== DEFAULT_PRODUCT_STATE.status) params.set('statut', STATUS_TO_URL[state.status]);
  return params;
}

export function toProductQuery(state: ProductListState): ProductListQuery {
  const query: ProductListQuery = {
    page: state.page,
    pageSize: LIST_PAGE_SIZE,
    sort: state.sort,
    order: state.order,
  };
  if (state.q) query.q = state.q;
  if (state.stock === 'DORMANT') query.dormant = true;
  else if (state.stock !== 'all') query.stockStatus = state.stock;
  if (state.categoryId) query.categoryId = state.categoryId;
  if (state.status !== 'all') query.isActive = state.status === 'active';
  return query;
}

export function hasProductFilters(state: ProductListState): boolean {
  return (
    state.q !== '' ||
    state.stock !== DEFAULT_PRODUCT_STATE.stock ||
    state.categoryId !== '' ||
    state.status !== DEFAULT_PRODUCT_STATE.status
  );
}

// Mouvements

export type MovementFilter = MovementType | '';

export interface MovementListState {
  page: number;
  /** Produit filtré (page Mouvements) ; vide = tous. */
  productId: string;
  type: MovementFilter;
  /** Dates ISO « AAAA-MM-JJ » (format attendu par l'API), vides si non filtrées. */
  from: string;
  to: string;
}

export const DEFAULT_MOVEMENT_STATE: MovementListState = { page: 1, productId: '', type: '', from: '', to: '' };

// ?page=&produit=<id>&type=entree|sortie|ajustement|inventaire|stock-initial&du=AAAA-MM-JJ&au=AAAA-MM-JJ
const MOVEMENT_TYPES: readonly MovementType[] = ['IN', 'OUT', 'ADJUSTMENT', 'INVENTORY', 'INITIAL'];
const TYPE_TO_URL: Record<MovementType, string> = {
  IN: 'entree',
  OUT: 'sortie',
  ADJUSTMENT: 'ajustement',
  INVENTORY: 'inventaire',
  INITIAL: 'stock-initial',
};

const isIsoDate = (value: string | null): value is string =>
  value !== null && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));

export function parseMovementParams(params: URLSearchParams): MovementListState {
  const type = MOVEMENT_TYPES.find((key) => TYPE_TO_URL[key] === params.get('type')) ?? '';
  const from = params.get('du');
  const to = params.get('au');
  return {
    page: readPage(params),
    productId: params.get('produit') ?? '',
    type,
    from: isIsoDate(from) ? from : '',
    to: isIsoDate(to) ? to : '',
  };
}

export function serializeMovementParams(state: MovementListState): URLSearchParams {
  const params = new URLSearchParams();
  if (state.page > 1) params.set('page', String(state.page));
  if (state.productId) params.set('produit', state.productId);
  if (state.type) params.set('type', TYPE_TO_URL[state.type]);
  if (state.from) params.set('du', state.from);
  if (state.to) params.set('au', state.to);
  return params;
}

/** `productId` : onglet Mouvements d'une fiche produit (prime sur le filtre de la page). */
export function toMovementQuery(state: MovementListState, productId?: string): MovementListQuery {
  const query: MovementListQuery = { page: state.page, pageSize: LIST_PAGE_SIZE };
  if (state.type) query.type = state.type;
  if (state.from) query.from = state.from;
  if (state.to) query.to = state.to;
  const product = productId ?? state.productId;
  if (product) query.productId = product;
  return query;
}

/** Filtres actifs (hors page) : état vide « aucun résultat » et bouton « Effacer les filtres ». */
export function hasMovementFilters(state: MovementListState): boolean {
  return state.productId !== '' || state.type !== '' || state.from !== '' || state.to !== '';
}

export const CLEARED_MOVEMENT_FILTERS = {
  productId: '',
  type: '',
  from: '',
  to: '',
} as const satisfies Partial<MovementListState>;

// Inventaires

export type InventoryStatusFilter = InventoryStatus | '';

export interface InventoryListState {
  page: number;
  status: InventoryStatusFilter;
}

export const DEFAULT_INVENTORY_STATE: InventoryListState = { page: 1, status: '' };

// ?page=&statut=en-cours|valides|annules
const INVENTORY_STATUSES: readonly InventoryStatus[] = ['IN_PROGRESS', 'VALIDATED', 'CANCELLED'];
const INVENTORY_STATUS_TO_URL: Record<InventoryStatus, string> = {
  IN_PROGRESS: 'en-cours',
  VALIDATED: 'valides',
  CANCELLED: 'annules',
};

export function parseInventoryParams(params: URLSearchParams): InventoryListState {
  return {
    page: readPage(params),
    status: INVENTORY_STATUSES.find((key) => INVENTORY_STATUS_TO_URL[key] === params.get('statut')) ?? '',
  };
}

export function serializeInventoryParams(state: InventoryListState): URLSearchParams {
  const params = new URLSearchParams();
  if (state.page > 1) params.set('page', String(state.page));
  if (state.status) params.set('statut', INVENTORY_STATUS_TO_URL[state.status]);
  return params;
}

export function toInventoryQuery(state: InventoryListState): InventoryListQuery {
  const query: InventoryListQuery = { page: state.page, pageSize: LIST_PAGE_SIZE };
  if (state.status) query.status = state.status;
  return query;
}
