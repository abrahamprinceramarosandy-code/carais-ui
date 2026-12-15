import { Download } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { type CsvExportOptions, useCsvExport } from '@/shared/hooks/useCsvExport';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { Button } from './Button';

interface ExportCsvButtonProps<T> extends CsvExportOptions<T> {
  /** Liste vide : rien à exporter. */
  disabled?: boolean;
}

/** « Exporter » : la liste filtrée (toutes les pages) en CSV lisible par Excel. */
export function ExportCsvButton<T>({ disabled = false, ...options }: ExportCsvButtonProps<T>) {
  const { t } = useTranslation();
  const online = useOnlineStatus();
  const { exportCsv, pending } = useCsvExport(options);

  return (
    <Button
      variant="secondary"
      aria-label={t('export.label')}
      loading={pending}
      disabled={disabled || !online}
      onClick={exportCsv}
    >
      <Download aria-hidden className="size-4.5" strokeWidth={1.8} />
      {t('export.button')}
    </Button>
  );
}
