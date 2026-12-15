import { Download, Share2 } from 'lucide-react';
import type { PdfFile } from '@/shared/hooks/usePdfFile';
import type { RowAction } from './RowActions';

/** Télécharger et partager (fichier PDF, menu de partage du téléphone : WhatsApp…). */
export function pdfRowActions(
  pdf: PdfFile,
  online: boolean,
  labels: { download: string; share: string },
): RowAction[] {
  const actions: RowAction[] = [
    {
      id: 'download',
      label: labels.download,
      icon: Download,
      disabled: !online || pdf.pending !== null,
      onSelect: pdf.download,
    },
  ];
  if (pdf.shareSupported) {
    actions.push({
      id: 'share',
      label: labels.share,
      icon: Share2,
      disabled: !online || !pdf.shareReady,
      onSelect: pdf.share,
    });
  }
  return actions;
}
