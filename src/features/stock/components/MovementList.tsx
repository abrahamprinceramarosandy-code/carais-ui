import { ArrowLeftRight, SearchX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { cn } from '@/shared/lib/cn';
import { LIST_PAGE_SIZE } from '@/shared/lib/url-list';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { Pagination } from '@/shared/ui/Pagination';
import { useMovements } from '../api/queries';
import {
  CLEARED_MOVEMENT_FILTERS,
  hasMovementFilters,
  type MovementListState,
  toMovementQuery,
} from '../hooks/list-params';
import { MovementFilters } from './MovementFilters';
import { MovementTable } from './MovementTable';

interface MovementListProps {
  state: MovementListState;
  update: (patch: Partial<MovementListState>) => void;
  /** Mouvements d'un seul produit (onglet de la fiche) : pas de colonne produit. */
  productId?: string;
}

export function MovementList({ state, update, productId }: MovementListProps) {
  const { t } = useTranslation('stock');
  const getErrorMessage = useErrorMessage();
  const movements = useMovements(toMovementQuery(state, productId));
  const items = movements.data?.items ?? [];
  const filtered = hasMovementFilters(state);
  const emptyWithFilters = !movements.isPending && !movements.isError && items.length === 0 && filtered;

  let body;
  if (movements.isError && !movements.data) {
    body = (
      <ErrorState
        title={t('movements.error')}
        message={getErrorMessage(movements.error)}
        onRetry={() => void movements.refetch()}
        retrying={movements.isRefetching}
      />
    );
  } else if (!movements.isPending && items.length === 0) {
    body = filtered ? (
      <EmptyState
        icon={SearchX}
        title={t('movements.noResults.title')}
        description={t('movements.noResults.description')}
        action={
          <Button
            variant="secondary"
            onClick={() => {
              update(CLEARED_MOVEMENT_FILTERS);
            }}
          >
            {t('movements.filters.clear')}
          </Button>
        }
      />
    ) : (
      <EmptyState
        icon={ArrowLeftRight}
        title={t('movements.empty.title')}
        description={t('movements.empty.description')}
      />
    );
  } else {
    body = (
      <div className={cn('transition-opacity', movements.isPlaceholderData && 'opacity-60')}>
        <MovementTable
          movements={items}
          isLoading={movements.isPending}
          showProduct={productId === undefined}
        />
        {movements.data && (
          <Pagination
            page={movements.data.page}
            pageSize={movements.data.pageSize || LIST_PAGE_SIZE}
            total={movements.data.total}
            onPageChange={(page) => {
              update({ page });
            }}
          />
        )}
      </div>
    );
  }

  return (
    <>
      <MovementFilters
        state={state}
        update={update}
        showClear={!emptyWithFilters}
        withProduct={productId === undefined}
      />
      {body}
    </>
  );
}
