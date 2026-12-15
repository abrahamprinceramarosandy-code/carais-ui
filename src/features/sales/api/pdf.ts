import { api } from '@/shared/api/client';
import { unwrap } from '@/shared/api/errors';
import type { PdfDocument } from './keys';

/**
 * PDF généré par l'API. Il exige la session (cookie) : on le récupère en Blob plutôt que d'ouvrir l'URL,
 * qui échouerait sans cookie tiers (Safari, Firefox).
 */
export function fetchDocumentPdf(type: PdfDocument, id: string): Promise<Blob> {
  const options = { params: { path: { id } }, parseAs: 'blob' } as const;
  switch (type) {
    case 'quote':
      return unwrap(api.GET('/api/v1/quotes/{id}/pdf', options));
    case 'salesOrder':
      return unwrap(api.GET('/api/v1/sales-orders/{id}/pdf', options));
    case 'deliveryNote':
      return unwrap(api.GET('/api/v1/delivery-notes/{id}/pdf', options));
    case 'invoice':
      return unwrap(api.GET('/api/v1/invoices/{id}/pdf', options));
  }
}
