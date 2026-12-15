import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import { invalidateSummaries, QUERY_ROOTS } from '@/shared/api/query-roots';
import { unwrap, unwrapEmpty } from '@/shared/api/errors';
import type { ContactInput } from '@/shared/contacts/contact-schema';
import { purchaseKeys } from './keys';
import type {
  CreateGoodsReceiptInput,
  CreatePriceRequestInput,
  CreatePurchaseOrderInput,
  CreateSupplierInput,
  GoodsReceiptDetail,
  OrderFromPriceRequestInput,
  PriceRequestDetail,
  PurchaseOrderDetail,
  RecordOfferInput,
  SupplierDetail,
  UpdateGoodsReceiptInput,
  UpdatePriceRequestInput,
  UpdatePurchaseOrderInput,
  UpdateSupplierInput,
} from './types';

/** Racine du stock (feature stock) : une réception validée change les quantités et le prix d'achat. */

function useSupplierCache() {
  const queryClient = useQueryClient();
  return {
    set: async (supplier: SupplierDetail) => {
      queryClient.setQueryData(purchaseKeys.supplier(supplier.id), supplier);
      await queryClient.invalidateQueries({ queryKey: [...purchaseKeys.suppliers(), 'list'] });
    },
    invalidate: (id: string) => queryClient.invalidateQueries({ queryKey: purchaseKeys.supplier(id) }),
  };
}

/** 409 « fournisseur semblable » : renvoyer avec `confirmDuplicate: true` si l'utilisateur confirme. */
export function useCreateSupplier() {
  const cache = useSupplierCache();
  return useMutation({
    mutationFn: (body: CreateSupplierInput) => unwrap(api.POST('/api/v1/suppliers', { body })),
    onSuccess: cache.set,
  });
}

/** `isActive: false` = désactiver (jamais de suppression). */
export function useUpdateSupplier(id: string) {
  const cache = useSupplierCache();
  return useMutation({
    mutationFn: (body: UpdateSupplierInput) =>
      unwrap(api.PATCH('/api/v1/suppliers/{id}', { params: { path: { id } }, body })),
    onSuccess: cache.set,
  });
}

export function useSaveSupplierContact(supplierId: string) {
  const cache = useSupplierCache();
  return useMutation({
    mutationFn: ({ contactId, body }: { contactId?: string; body: ContactInput }) =>
      contactId
        ? unwrap(
            api.PATCH('/api/v1/suppliers/{id}/contacts/{contactId}', {
              params: { path: { id: supplierId, contactId } },
              body,
            }),
          )
        : unwrap(api.POST('/api/v1/suppliers/{id}/contacts', { params: { path: { id: supplierId } }, body })),
    onSuccess: () => cache.invalidate(supplierId),
  });
}

export function useDeleteSupplierContact(supplierId: string) {
  const cache = useSupplierCache();
  return useMutation({
    mutationFn: (contactId: string) =>
      unwrapEmpty(
        api.DELETE('/api/v1/suppliers/{id}/contacts/{contactId}', {
          params: { path: { id: supplierId, contactId } },
        }),
      ),
    onSuccess: () => cache.invalidate(supplierId),
  });
}

/** Produit fourni (ajout ou référence chez le fournisseur) ; aucun prix sur ce lien. */
export function useSetSupplierProduct(supplierId: string) {
  const cache = useSupplierCache();
  return useMutation({
    mutationFn: ({ productId, supplierReference }: { productId: string; supplierReference: string | null }) =>
      unwrap(
        api.PUT('/api/v1/suppliers/{id}/products/{productId}', {
          params: { path: { id: supplierId, productId } },
          body: { supplierReference },
        }),
      ),
    onSuccess: () => cache.invalidate(supplierId),
  });
}

export function useRemoveSupplierProduct(supplierId: string) {
  const cache = useSupplierCache();
  return useMutation({
    mutationFn: (productId: string) =>
      unwrapEmpty(
        api.DELETE('/api/v1/suppliers/{id}/products/{productId}', {
          params: { path: { id: supplierId, productId } },
        }),
      ),
    onSuccess: () => cache.invalidate(supplierId),
  });
}

/** Met la demande en cache avec la réponse de l'API, rafraîchit les listes et le comparatif. */
function usePriceRequestCache() {
  const queryClient = useQueryClient();
  return async (request: PriceRequestDetail) => {
    queryClient.setQueryData(purchaseKeys.priceRequest(request.id), request);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: [...purchaseKeys.priceRequests(), 'list'] }),
      queryClient.invalidateQueries({ queryKey: purchaseKeys.comparison(request.id) }),
    ]);
  };
}

export function useCreatePriceRequest() {
  const cache = usePriceRequestCache();
  return useMutation({
    mutationFn: (body: CreatePriceRequestInput) => unwrap(api.POST('/api/v1/price-requests', { body })),
    onSuccess: cache,
  });
}

export function useUpdatePriceRequest(id: string) {
  const cache = usePriceRequestCache();
  return useMutation({
    mutationFn: (body: UpdatePriceRequestInput) =>
      unwrap(api.PATCH('/api/v1/price-requests/{id}', { params: { path: { id } }, body })),
    onSuccess: cache,
  });
}

export type PriceRequestTransition =
  { action: 'send' } | { action: 'close' } | { action: 'cancel'; reason: string };

export function usePriceRequestTransition(id: string) {
  const cache = usePriceRequestCache();
  return useMutation({
    mutationFn: (transition: PriceRequestTransition) => {
      const path = { params: { path: { id } } };
      switch (transition.action) {
        case 'send':
          return unwrap(api.POST('/api/v1/price-requests/{id}/send', path));
        case 'close':
          return unwrap(api.POST('/api/v1/price-requests/{id}/close', path));
        case 'cancel':
          return unwrap(
            api.POST('/api/v1/price-requests/{id}/cancel', { ...path, body: { reason: transition.reason } }),
          );
      }
    },
    onSuccess: cache,
  });
}

/** Réponse d'un fournisseur : un produit absent des prix = non proposé. */
export function useRecordOffer(id: string) {
  const cache = usePriceRequestCache();
  return useMutation({
    mutationFn: ({ supplierId, body }: { supplierId: string; body: RecordOfferInput }) =>
      unwrap(
        api.PUT('/api/v1/price-requests/{id}/suppliers/{supplierId}/offer', {
          params: { path: { id, supplierId } },
          body,
        }),
      ),
    onSuccess: cache,
  });
}

export function useDeclineOffer(id: string) {
  const cache = usePriceRequestCache();
  return useMutation({
    mutationFn: ({ supplierId, reason }: { supplierId: string; reason: string | null }) =>
      unwrap(
        api.POST('/api/v1/price-requests/{id}/suppliers/{supplierId}/decline', {
          params: { path: { id, supplierId } },
          body: { reason },
        }),
      ),
    onSuccess: cache,
  });
}

/** « Commander chez ce fournisseur » ou au meilleur prix par produit : bons de commande en brouillon. */
export function useOrderFromPriceRequest(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: OrderFromPriceRequestInput) =>
      unwrap(api.POST('/api/v1/price-requests/{id}/purchase-orders', { params: { path: { id } }, body })),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: purchaseKeys.priceRequests() }),
        queryClient.invalidateQueries({ queryKey: [...purchaseKeys.orders(), 'list'] }),
      ]),
  });
}

function usePurchaseOrderCache() {
  const queryClient = useQueryClient();
  return async (order: PurchaseOrderDetail) => {
    queryClient.setQueryData(purchaseKeys.order(order.id), order);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: [...purchaseKeys.orders(), 'list'] }),
      // La demande de prix d'origine liste ses bons de commande
      queryClient.invalidateQueries({ queryKey: purchaseKeys.priceRequests() }),
    ]);
  };
}

export function useCreatePurchaseOrder() {
  const cache = usePurchaseOrderCache();
  return useMutation({
    mutationFn: (body: CreatePurchaseOrderInput) => unwrap(api.POST('/api/v1/purchase-orders', { body })),
    onSuccess: cache,
  });
}

/** Brouillon seulement. Les lignes envoyées remplacent toutes les lignes. */
export function useUpdatePurchaseOrder(id: string) {
  const cache = usePurchaseOrderCache();
  return useMutation({
    mutationFn: (body: UpdatePurchaseOrderInput) =>
      unwrap(api.PATCH('/api/v1/purchase-orders/{id}', { params: { path: { id } }, body })),
    onSuccess: cache,
  });
}

export type PurchaseOrderTransition = { action: 'send' } | { action: 'cancel'; reason: string };

export function usePurchaseOrderTransition(id: string) {
  const cache = usePurchaseOrderCache();
  return useMutation({
    mutationFn: (transition: PurchaseOrderTransition) => {
      const path = { params: { path: { id } } };
      return transition.action === 'send'
        ? unwrap(api.POST('/api/v1/purchase-orders/{id}/send', path))
        : unwrap(
            api.POST('/api/v1/purchase-orders/{id}/cancel', { ...path, body: { reason: transition.reason } }),
          );
    },
    onSuccess: cache,
  });
}

/** Réception : le bon de commande (reçu, reste à recevoir), le stock et le prix d'achat changent. */
function useReceiptCache() {
  const queryClient = useQueryClient();
  return async (receipt: GoodsReceiptDetail | null) => {
    if (receipt) queryClient.setQueryData(purchaseKeys.receipt(receipt.id), receipt);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: [...purchaseKeys.receipts(), 'list'] }),
      queryClient.invalidateQueries({ queryKey: purchaseKeys.orders() }),
      queryClient.invalidateQueries({ queryKey: QUERY_ROOTS.stock }),
      invalidateSummaries(queryClient),
      // Stock affiché dans la réception et prix payés (comparatif, historique)
      queryClient.invalidateQueries({ queryKey: [...purchaseKeys.all, 'product'] }),
      queryClient.invalidateQueries({ queryKey: [...purchaseKeys.all, 'price-history'] }),
    ]);
  };
}

export function useCreateGoodsReceipt() {
  const cache = useReceiptCache();
  return useMutation({
    mutationFn: (body: CreateGoodsReceiptInput) => unwrap(api.POST('/api/v1/goods-receipts', { body })),
    onSuccess: cache,
  });
}

export function useUpdateGoodsReceipt(id: string) {
  const cache = useReceiptCache();
  return useMutation({
    mutationFn: (body: UpdateGoodsReceiptInput) =>
      unwrap(api.PATCH('/api/v1/goods-receipts/{id}', { params: { path: { id } }, body })),
    onSuccess: cache,
  });
}

/** Validation = entrée en stock des quantités reçues (définitive). */
export function useValidateGoodsReceipt() {
  const cache = useReceiptCache();
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(api.POST('/api/v1/goods-receipts/{id}/validate', { params: { path: { id } } })),
    onSuccess: cache,
  });
}

/** Brouillon seulement. */
export function useDeleteGoodsReceipt() {
  const cache = useReceiptCache();
  return useMutation({
    mutationFn: (id: string) =>
      unwrapEmpty(api.DELETE('/api/v1/goods-receipts/{id}', { params: { path: { id } } })),
    onSuccess: () => cache(null),
  });
}
