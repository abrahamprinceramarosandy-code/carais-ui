import { api } from '@/shared/api/client';
import { unwrap } from '@/shared/api/errors';
import type { Permission } from '@/shared/auth/permissions';
import { formatPhone } from '@/shared/lib/format/phone';

export type SearchGroupId =
  | 'customers'
  | 'products'
  | 'suppliers'
  | 'quotes'
  | 'orders'
  | 'invoices'
  | 'deliveryNotes'
  | 'purchaseOrders';

export interface SearchHit {
  id: string;
  /** null : facture en brouillon (sans numéro). */
  title: string | null;
  subtitle: string;
  href: string;
}

export interface SearchResult {
  hits: SearchHit[];
  /** Nombre total de résultats côté API (« Voir les 12 résultats »). */
  total: number;
}

interface SearchGroup {
  id: SearchGroupId;
  permission: Permission;
  /** Liste du module filtrée sur la même recherche. */
  listPath: string;
  search: (q: string, signal: AbortSignal) => Promise<SearchResult>;
}

export const RESULTS_PER_GROUP = 5;

const page = (q: string) => ({ q, page: 1, pageSize: RESULTS_PER_GROUP });
const joined = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(' · ');

export const SEARCH_GROUPS: readonly SearchGroup[] = [
  {
    id: 'customers',
    permission: 'customers.view',
    listPath: '/clients',
    search: async (q, signal) => {
      const data = await unwrap(api.GET('/api/v1/customers', { params: { query: page(q) }, signal }));
      return {
        total: data.total,
        hits: data.items.map((customer) => ({
          id: customer.id,
          title: customer.name,
          subtitle: joined(customer.phone ? formatPhone(customer.phone) : null, customer.city),
          href: `/clients/${customer.id}`,
        })),
      };
    },
  },
  {
    id: 'products',
    permission: 'stock.view',
    listPath: '/stock',
    search: async (q, signal) => {
      const data = await unwrap(api.GET('/api/v1/products', { params: { query: page(q) }, signal }));
      return {
        total: data.total,
        hits: data.items.map((product) => ({
          id: product.id,
          title: product.name,
          subtitle: product.reference,
          href: `/stock/produits/${product.id}`,
        })),
      };
    },
  },
  {
    id: 'suppliers',
    permission: 'purchases.view',
    listPath: '/achats/fournisseurs',
    search: async (q, signal) => {
      const data = await unwrap(api.GET('/api/v1/suppliers', { params: { query: page(q) }, signal }));
      return {
        total: data.total,
        hits: data.items.map((supplier) => ({
          id: supplier.id,
          title: supplier.name,
          subtitle: joined(supplier.phone ? formatPhone(supplier.phone) : null, supplier.city),
          href: `/achats/fournisseurs/${supplier.id}`,
        })),
      };
    },
  },
  {
    id: 'quotes',
    permission: 'sales.view',
    listPath: '/ventes/devis',
    search: async (q, signal) => {
      const data = await unwrap(api.GET('/api/v1/quotes', { params: { query: page(q) }, signal }));
      return {
        total: data.total,
        hits: data.items.map((quote) => ({
          id: quote.id,
          title: quote.number,
          subtitle: quote.customer.name,
          href: `/ventes/devis/${quote.id}`,
        })),
      };
    },
  },
  {
    id: 'orders',
    permission: 'orders.view',
    listPath: '/ventes/commandes',
    search: async (q, signal) => {
      const data = await unwrap(api.GET('/api/v1/sales-orders', { params: { query: page(q) }, signal }));
      return {
        total: data.total,
        hits: data.items.map((order) => ({
          id: order.id,
          title: order.number,
          subtitle: order.customer.name,
          href: `/ventes/commandes/${order.id}`,
        })),
      };
    },
  },
  {
    id: 'invoices',
    permission: 'sales.view',
    listPath: '/ventes/factures',
    search: async (q, signal) => {
      const data = await unwrap(api.GET('/api/v1/invoices', { params: { query: page(q) }, signal }));
      return {
        total: data.total,
        hits: data.items.map((invoice) => ({
          id: invoice.id,
          title: invoice.number ?? null,
          subtitle: invoice.customer.name,
          href: `/ventes/factures/${invoice.id}`,
        })),
      };
    },
  },
  {
    id: 'deliveryNotes',
    permission: 'deliveryNotes.view',
    listPath: '/ventes/livraisons',
    search: async (q, signal) => {
      const data = await unwrap(api.GET('/api/v1/delivery-notes', { params: { query: page(q) }, signal }));
      return {
        total: data.total,
        hits: data.items.map((note) => ({
          id: note.id,
          title: note.number,
          subtitle: note.customer.name,
          href: `/ventes/livraisons/${note.id}`,
        })),
      };
    },
  },
  {
    id: 'purchaseOrders',
    permission: 'purchases.view',
    listPath: '/achats/bons-de-commande',
    search: async (q, signal) => {
      const data = await unwrap(api.GET('/api/v1/purchase-orders', { params: { query: page(q) }, signal }));
      return {
        total: data.total,
        hits: data.items.map((order) => ({
          id: order.id,
          title: order.number,
          subtitle: order.supplier.name,
          href: `/achats/bons-de-commande/${order.id}`,
        })),
      };
    },
  },
];
