import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { type CsvColumn, toCsv } from '@/shared/lib/csv';
import { downloadBlob } from '@/shared/lib/download';
import { todayIsoDate } from '@/shared/lib/format/date';
import { notify } from '@/shared/ui/toast';

/** Plus grande page acceptée par l'API. */
const EXPORT_PAGE_SIZE = 100;
/** Garde-fou pour un téléphone : au-delà, l'export s'arrête et le dit. */
export const EXPORT_MAX_ROWS = 5000;

export interface ListPage<T> {
  items: readonly T[];
  total: number;
}

/** Une page de la liste, avec les filtres de l'écran. */
export type FetchListPage<T> = (page: number, pageSize: number) => Promise<ListPage<T>>;

/** Relit toute la liste filtrée, page par page (il n'existe pas d'export côté API). */
export async function collectPages<T>(
  fetchPage: FetchListPage<T>,
  maxRows = EXPORT_MAX_ROWS,
): Promise<{ rows: T[]; total: number }> {
  const rows: T[] = [];
  let total = 0;
  for (let page = 1; rows.length < maxRows; page += 1) {
    const result = await fetchPage(page, EXPORT_PAGE_SIZE);
    total = result.total;
    rows.push(...result.items);
    if (result.items.length === 0 || rows.length >= total) break;
  }
  return { rows: rows.slice(0, maxRows), total };
}

export interface CsvExportOptions<T> {
  /** Début du nom du fichier (« clients ») ; la date du jour est ajoutée. */
  fileName: string;
  columns: readonly CsvColumn<T>[];
  fetchPage: FetchListPage<T>;
}

/** Export CSV de la liste filtrée. */
export function useCsvExport<T>({ fileName, columns, fetchPage }: CsvExportOptions<T>) {
  const { t } = useTranslation();
  const getErrorMessage = useErrorMessage();
  const [pending, setPending] = useState(false);
  // Bloque un second clic avant que `pending` ne soit rendu
  const running = useRef(false);

  const run = async () => {
    if (running.current) return;
    running.current = true;
    setPending(true);
    try {
      const { rows, total } = await collectPages(fetchPage);
      const csv = toCsv(columns, rows);
      downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `${fileName}-${todayIsoDate()}.csv`);
      notify.success(
        total > rows.length
          ? t('export.truncated', { count: rows.length })
          : t('export.done', { count: rows.length }),
      );
    } catch (error) {
      notify.error(getErrorMessage(error));
    } finally {
      running.current = false;
      setPending(false);
    }
  };

  return {
    pending,
    exportCsv: () => {
      void run();
    },
  };
}
