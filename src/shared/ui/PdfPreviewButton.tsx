import { Eye } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { PdfFile } from '@/shared/hooks/usePdfFile';
import { Button } from './Button';

export function PdfPreviewButton({ pdf, online }: { pdf: PdfFile; online: boolean }) {
  const { t } = useTranslation();
  return (
    <Button variant="secondary" onClick={pdf.preview} loading={pdf.pending === 'preview'} disabled={!online}>
      {pdf.pending !== 'preview' && <Eye aria-hidden className="size-4.5" strokeWidth={1.8} />}
      {t('pdf.preview')}
    </Button>
  );
}
