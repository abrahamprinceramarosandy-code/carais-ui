import { usePdfFile } from '@/shared/hooks/usePdfFile';
import { type PdfDocument, salesKeys } from '../api/keys';
import { fetchDocumentPdf } from '../api/pdf';

interface PdfOptions {
  type: PdfDocument;
  id: string;
  /** Version du document (updatedAt) : un document modifié a un autre PDF. */
  version: string;
  /** Nom du fichier sans extension (« Devis-D-0001 »). */
  fileName: string;
  /** Titre proposé au partage (« Devis D-0001 – Entreprise »). */
  shareTitle: string;
  /** Faux : pas de préchargement (le rôle ne voit pas ce PDF). */
  enabled?: boolean;
}

/** PDF d'un devis, d'une commande, d'un bon de livraison ou d'une facture (aperçu, téléchargement, partage). */
export function useDocumentPdf({ type, id, version, fileName, shareTitle, enabled = true }: PdfOptions) {
  return usePdfFile({
    queryKey: salesKeys.pdf(type, id, version),
    load: () => fetchDocumentPdf(type, id),
    fileName,
    shareTitle,
    enabled,
  });
}
