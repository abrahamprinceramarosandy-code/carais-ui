import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button';

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}

export function Pagination({ page, pageSize, total, onPageChange }: PaginationProps) {
  const { t } = useTranslation();
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <nav
      aria-label={t('pagination.label')}
      className="flex items-center justify-between gap-3 border-t border-border-subtle px-4 py-3 md:px-5"
    >
      <p className="text-sm text-text-secondary tabular-nums">{t('pagination.range', { from, to, total })}</p>
      {pageCount > 1 && (
        <div className="flex items-center gap-2">
          <span className="hidden text-sm text-text-secondary tabular-nums md:inline">
            {t('pagination.page', { page, pageCount })}
          </span>
          <Button
            variant="secondary"
            size="iconSm"
            aria-label={t('pagination.previous')}
            disabled={page <= 1}
            onClick={() => {
              onPageChange(page - 1);
            }}
          >
            <ChevronLeft aria-hidden className="size-4.5" strokeWidth={2} />
          </Button>
          <Button
            variant="secondary"
            size="iconSm"
            aria-label={t('pagination.next')}
            disabled={page >= pageCount}
            onClick={() => {
              onPageChange(page + 1);
            }}
          >
            <ChevronRight aria-hidden className="size-4.5" strokeWidth={2} />
          </Button>
        </div>
      )}
    </nav>
  );
}
