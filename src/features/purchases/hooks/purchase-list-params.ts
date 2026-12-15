import { fromUrl, LIST_PAGE_SIZE, readIsoDate, readPage } from '@/shared/lib/url-list';
import type {
  GoodsReceiptListQuery,
  GoodsReceiptStatus,
  PriceRequestListQuery,
  PriceRequestStatus,
  PurchaseOrderListQuery,
  PurchaseOrderStatus,
  SupplierListQuery,
} from '../api/types';

/** État d'une liste de documents d'achat, gardé dans l'URL (liens partageables, retour arrière). */
export interface PurchaseListState<S extends string> {
  q: string;
  page: number;
  status: S | '';
  supplierId: string;
  /** Période sur la date du document, « AAAA-MM-JJ » (bons de commande, réceptions). */
  from: string;
  to: string;
}

/** Codec d'URL en français : ?q=&page=&statut=&fournisseur=&du=&au=. */
function purchaseListCodec<S extends string>(statusToUrl: Record<S, string>) {
  const isStatus = (key: string): key is S => Object.hasOwn(statusToUrl, key);
  const statuses = Object.keys(statusToUrl).filter(isStatus);
  const defaults: PurchaseListState<S> = { q: '', page: 1, status: '', supplierId: '', from: '', to: '' };
  return {
    defaults,
    statuses,
    parse(params: URLSearchParams): PurchaseListState<S> {
      const statusParam = params.get('statut');
      return {
        q: params.get('q')?.trim() ?? '',
        page: readPage(params),
        status: statuses.find((status) => statusToUrl[status] === statusParam) ?? '',
        supplierId: params.get('fournisseur') ?? '',
        from: readIsoDate(params.get('du')),
        to: readIsoDate(params.get('au')),
      };
    },
    serialize(state: PurchaseListState<S>): URLSearchParams {
      const params = new URLSearchParams();
      if (state.q) params.set('q', state.q);
      if (state.page > 1) params.set('page', String(state.page));
      if (state.status) params.set('statut', statusToUrl[state.status]);
      if (state.supplierId) params.set('fournisseur', state.supplierId);
      if (state.from) params.set('du', state.from);
      if (state.to) params.set('au', state.to);
      return params;
    },
    hasFilters(state: PurchaseListState<S>): boolean {
      return Boolean(state.q || state.status || state.supplierId || state.from || state.to);
    },
  };
}

function baseQuery<S extends string>(state: PurchaseListState<S>) {
  return {
    page: state.page,
    pageSize: LIST_PAGE_SIZE,
    ...(state.q ? { q: state.q } : {}),
    ...(state.status ? { status: state.status } : {}),
    ...(state.supplierId ? { supplierId: state.supplierId } : {}),
  };
}

const period = (state: { from: string; to: string }) => ({
  ...(state.from ? { from: state.from } : {}),
  ...(state.to ? { to: state.to } : {}),
});

export const priceRequestListCodec = purchaseListCodec<PriceRequestStatus>({
  DRAFT: 'brouillon',
  SENT: 'envoyee',
  CLOSED: 'cloturee',
  CANCELLED: 'annulee',
});

/** Demandes de prix : pas de période dans l'API. */
export function toPriceRequestQuery(state: PurchaseListState<PriceRequestStatus>): PriceRequestListQuery {
  return baseQuery(state);
}

export const purchaseOrderListCodec = purchaseListCodec<PurchaseOrderStatus>({
  DRAFT: 'brouillon',
  SENT: 'envoye',
  PARTIALLY_RECEIVED: 'recu-en-partie',
  RECEIVED: 'recu',
  CANCELLED: 'annule',
});

export function toPurchaseOrderQuery(state: PurchaseListState<PurchaseOrderStatus>): PurchaseOrderListQuery {
  return { ...baseQuery(state), ...period(state) };
}

export const receiptListCodec = purchaseListCodec<GoodsReceiptStatus>({
  DRAFT: 'brouillon',
  VALIDATED: 'validee',
});

export function toReceiptQuery(state: PurchaseListState<GoodsReceiptStatus>): GoodsReceiptListQuery {
  return { ...baseQuery(state), ...period(state) };
}

export type SupplierStatusFilter = 'active' | 'inactive' | 'all';
export type SupplierSort = NonNullable<SupplierListQuery['sort']>;

export interface SupplierListState {
  q: string;
  page: number;
  status: SupplierStatusFilter;
  city: string;
  sort: SupplierSort;
}

const SUPPLIER_STATUS_TO_URL: Record<SupplierStatusFilter, string> = {
  active: 'actifs',
  inactive: 'inactifs',
  all: 'tous',
};
const SUPPLIER_SORT_TO_URL: Record<SupplierSort, string> = {
  name: 'nom',
  city: 'ville',
  createdAt: 'recent',
};

/** Fournisseurs : ?q=&page=&statut=actifs|inactifs|tous&ville=&tri=nom|ville|recent. */
export const supplierListCodec = {
  defaults: { q: '', page: 1, status: 'active', city: '', sort: 'name' } satisfies SupplierListState,
  parse(params: URLSearchParams): SupplierListState {
    return {
      q: params.get('q')?.trim() ?? '',
      page: readPage(params),
      status: fromUrl(SUPPLIER_STATUS_TO_URL, params.get('statut'), 'active'),
      city: params.get('ville')?.trim() ?? '',
      sort: fromUrl(SUPPLIER_SORT_TO_URL, params.get('tri'), 'name'),
    };
  },
  serialize(state: SupplierListState): URLSearchParams {
    const params = new URLSearchParams();
    if (state.q) params.set('q', state.q);
    if (state.page > 1) params.set('page', String(state.page));
    if (state.status !== 'active') params.set('statut', SUPPLIER_STATUS_TO_URL[state.status]);
    if (state.city) params.set('ville', state.city);
    if (state.sort !== 'name') params.set('tri', SUPPLIER_SORT_TO_URL[state.sort]);
    return params;
  },
  hasFilters(state: SupplierListState): boolean {
    return Boolean(state.q || state.city || state.status !== 'active');
  },
};

export function toSupplierQuery(state: SupplierListState): SupplierListQuery {
  return {
    page: state.page,
    pageSize: LIST_PAGE_SIZE,
    sort: state.sort,
    // Les plus récents d'abord ; nom et ville par ordre alphabétique
    order: state.sort === 'createdAt' ? 'desc' : 'asc',
    ...(state.q ? { q: state.q } : {}),
    ...(state.city ? { city: state.city } : {}),
    ...(state.status === 'all' ? {} : { isActive: state.status === 'active' }),
  };
}
