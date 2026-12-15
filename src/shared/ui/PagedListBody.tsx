import type { LucideIcon } from 'lucide-react';
import { SearchX } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { cn } from '@/shared/lib/cn';
import { LIST_PAGE_SIZE } from '@/shared/lib/url-list';
import { Button } from './Button';
import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';
import { Pagination } from './Pagination';

interface PageQuery {
  data?: { page: number; pageSize: number; total: number; items: readonly unknown[] };
  isPending: boolean;
  isError: boolean;
  error: unknown;
  isPlaceholderData: boolean;
  isRefetching: boolean;
  refetch: () => unknown;
}

interface PagedListBodyProps {
  query: PageQuery;
  /** Filtres actifs : l'état vide propose « Effacer les filtres » au lieu de la création. */
  filtered: boolean;
  onClearFilters: () => void;
  onPageChange: (page: number) => void;
  errorTitle: string;
  empty: { icon: LucideIcon; title: string; description: string; action?: ReactNode };
  /** Tableau (ou squelette quand `query.isPending`). */
  children: ReactNode;
  /** Totaux de la sélection, sous le tableau. */
  footer?: ReactNode;
  /** Aucun résultat avec les filtres actifs (défaut : « Aucun document ne correspond »). */
  noResultsTitle?: string;
}

/** Les quatre états d'une liste paginée : erreur, vide (ou sans résultat), tableau, page suivante. */
export function PagedListBody({
  query,
  filtered,
  onClearFilters,
  onPageChange,
  errorTitle,
  empty,
  children,
  footer,
  noResultsTitle,
}: PagedListBodyProps) {
  const { t } = useTranslation();
  const getErrorMessage = useErrorMessage();

  if (query.isError && !query.data) {
    return (
      <ErrorState
        title={errorTitle}
        message={getErrorMessage(query.error)}
        onRetry={() => void query.refetch()}
        retrying={query.isRefetching}
      />
    );
  }
  if (!query.isPending && (query.data?.items.length ?? 0) === 0) {
    return filtered ? (
      <EmptyState
        icon={SearchX}
        title={noResultsTitle ?? t('lists.noResults.title')}
        description={t('lists.noResults.description')}
        action={
          <Button variant="secondary" onClick={onClearFilters}>
            {t('lists.clearFilters')}
          </Button>
        }
      />
    ) : (
      <EmptyState
        icon={empty.icon}
        title={empty.title}
        description={empty.description}
        action={empty.action}
      />
    );
  }
  return (
    <div className={cn('transition-opacity', query.isPlaceholderData && 'opacity-60')}>
      {children}
      {footer}
      {query.data && (
        <Pagination
          page={query.data.page}
          pageSize={query.data.pageSize || LIST_PAGE_SIZE}
          total={query.data.total}
          onPageChange={onPageChange}
        />
      )}
    </div>
  );
}
