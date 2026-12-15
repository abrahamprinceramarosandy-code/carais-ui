import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import { invalidateSummaries } from '@/shared/api/query-roots';
import { unwrap } from '@/shared/api/errors';
import { referenceKeys } from '@/shared/reference/queries';
import { stockKeys } from './keys';
import type {
  AdjustmentInput,
  CountLineInput,
  CreateInventoryInput,
  CreateProductInput,
  Inventory,
  InventoryLine,
  Product,
  UpdateProductInput,
} from './types';

/**
 * Met la fiche en cache avec la réponse de l'API, puis invalide listes, résumé et mouvements.
 * On n'attend pas les rechargements : l'écran rend la main dès que l'écriture est confirmée.
 */
function useStockCache() {
  const queryClient = useQueryClient();
  return {
    setProduct: (product: Product) => {
      queryClient.setQueryData(stockKeys.product(product.id), product);
    },
    refresh: (productId?: string) => {
      void Promise.all([
        queryClient.invalidateQueries({ queryKey: [...stockKeys.products(), 'list'] }),
        queryClient.invalidateQueries({ queryKey: stockKeys.summary() }),
        queryClient.invalidateQueries({ queryKey: stockKeys.movements() }),
        // Le nombre de produits par catégorie / unité change aussi
        queryClient.invalidateQueries({ queryKey: referenceKeys.categories }),
        queryClient.invalidateQueries({ queryKey: referenceKeys.units }),
        productId ? queryClient.invalidateQueries({ queryKey: stockKeys.product(productId) }) : undefined,
        invalidateSummaries(queryClient),
      ]);
    },
  };
}

export function useCreateProduct() {
  const cache = useStockCache();
  return useMutation({
    mutationFn: (body: CreateProductInput) => unwrap(api.POST('/api/v1/products', { body })),
    onSuccess: (product) => {
      cache.setProduct(product);
      cache.refresh();
    },
  });
}

export function useUpdateProduct(id: string) {
  const cache = useStockCache();
  return useMutation({
    mutationFn: (body: UpdateProductInput) =>
      unwrap(api.PATCH('/api/v1/products/{id}', { params: { path: { id } }, body })),
    onSuccess: (product) => {
      cache.setProduct(product);
      cache.refresh();
    },
  });
}

/**
 * Photo du produit (limites : `shared/lib/image-file`). La réponse est le produit à jour (`photoUrl` relatif et
 * versionné, null après un retrait).
 */
export function useUploadProductPhoto(id: string) {
  const cache = useStockCache();
  return useMutation({
    mutationFn: (file: File) =>
      unwrap(
        api.POST('/api/v1/products/{id}/photo', {
          params: { path: { id } },
          // Envoi multipart : le corps typé (`file` en chaîne binaire dans la spec) est remplacé par le FormData
          body: { file: file.name },
          bodySerializer: () => {
            const data = new FormData();
            data.append('file', file);
            return data;
          },
        }),
      ),
    onSuccess: (product) => {
      cache.setProduct(product);
      cache.refresh();
    },
  });
}

export function useDeleteProductPhoto(id: string) {
  const cache = useStockCache();
  return useMutation({
    mutationFn: () => unwrap(api.DELETE('/api/v1/products/{id}/photo', { params: { path: { id } } })),
    onSuccess: (product) => {
      cache.setProduct(product);
      cache.refresh();
    },
  });
}

/** POST /stock/adjustments : quantité positive = ajout, négative = retrait ; motif obligatoire. */
export function useAdjustStock() {
  const cache = useStockCache();
  return useMutation({
    mutationFn: (body: AdjustmentInput) => unwrap(api.POST('/api/v1/stock/adjustments', { body })),
    onSuccess: (movement) => {
      cache.refresh(movement.product.id);
    },
  });
}

// Inventaires

function useInventoryCache() {
  const queryClient = useQueryClient();
  return {
    setInventory: (inventory: Inventory) => {
      queryClient.setQueryData(stockKeys.inventory(inventory.id), inventory);
    },
    /** Ligne comptée : la réponse de l'API remplace la ligne, la fiche est rechargée en arrière-plan. */
    setLine: (inventoryId: string, line: InventoryLine) => {
      queryClient.setQueryData<Inventory>(stockKeys.inventory(inventoryId), (current) =>
        current
          ? { ...current, lines: current.lines.map((item) => (item.id === line.id ? line : item)) }
          : current,
      );
      void queryClient.invalidateQueries({ queryKey: stockKeys.inventory(inventoryId) });
      void queryClient.invalidateQueries({ queryKey: [...stockKeys.inventories(), 'list'] });
    },
    refreshLists: () => {
      void queryClient.invalidateQueries({ queryKey: [...stockKeys.inventories(), 'list'] });
    },
    /** Le stock a été corrigé par l'API. */
    refreshStock: () => {
      void queryClient.invalidateQueries({ queryKey: [...stockKeys.products()] });
      void queryClient.invalidateQueries({ queryKey: stockKeys.summary() });
      void queryClient.invalidateQueries({ queryKey: stockKeys.movements() });
      void invalidateSummaries(queryClient);
    },
  };
}

/** POST /inventories : une ligne par produit actif du périmètre (422 si un inventaire est déjà en cours). */
export function useCreateInventory() {
  const cache = useInventoryCache();
  return useMutation({
    mutationFn: (body: CreateInventoryInput) => unwrap(api.POST('/api/v1/inventories', { body })),
    onSuccess: (inventory) => {
      cache.setInventory(inventory);
      cache.refreshLists();
    },
  });
}

/** PATCH /inventories/{id}/lines/{lineId} : quantité comptée, motif obligatoire en cas d'écart. */
export function useCountLine(inventoryId: string) {
  const cache = useInventoryCache();
  return useMutation({
    mutationFn: ({ lineId, body }: { lineId: string; body: CountLineInput }) =>
      unwrap(
        api.PATCH('/api/v1/inventories/{id}/lines/{lineId}', {
          params: { path: { id: inventoryId, lineId } },
          body,
        }),
      ),
    onSuccess: (line) => {
      cache.setLine(inventoryId, line);
    },
  });
}

export function useValidateInventory(id: string) {
  const cache = useInventoryCache();
  return useMutation({
    mutationFn: () => unwrap(api.POST('/api/v1/inventories/{id}/validate', { params: { path: { id } } })),
    onSuccess: (inventory) => {
      cache.setInventory(inventory);
      cache.refreshLists();
      cache.refreshStock();
    },
  });
}

export function useCancelInventory(id: string) {
  const cache = useInventoryCache();
  return useMutation({
    mutationFn: (reason: string) =>
      unwrap(api.POST('/api/v1/inventories/{id}/cancel', { params: { path: { id } }, body: { reason } })),
    onSuccess: (inventory) => {
      cache.setInventory(inventory);
      cache.refreshLists();
    },
  });
}
