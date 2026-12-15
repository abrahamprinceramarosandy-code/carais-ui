import { api } from '@/shared/api/client';
import { unwrap } from '@/shared/api/errors';

/**
 * PDF d'une demande de prix (`supplierId` : exemplaire au nom d'un fournisseur) ou d'un bon de commande.
 * Il exige la session : récupéré en Blob par le client API (voir usePdfFile).
 */
export function fetchPriceRequestPdf(id: string, supplierId?: string): Promise<Blob> {
  return unwrap(
    api.GET('/api/v1/price-requests/{id}/pdf', {
      params: { path: { id }, query: supplierId ? { supplierId } : {} },
      parseAs: 'blob',
    }),
  );
}

export function fetchPurchaseOrderPdf(id: string): Promise<Blob> {
  return unwrap(api.GET('/api/v1/purchase-orders/{id}/pdf', { params: { path: { id } }, parseAs: 'blob' }));
}
