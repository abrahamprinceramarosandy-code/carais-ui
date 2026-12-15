import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { cn } from '@/shared/lib/cn';
import type { SortOrder } from '@/shared/lib/url-list';
import { Skeleton } from './Skeleton';

export interface DataTableColumn<T> {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  /** Colonne triable côté serveur : clé envoyée à l'API. */
  sortKey?: string;
  align?: 'left' | 'right';
  className?: string;
  /** Colonne secondaire masquée sur tablette (768–1199 px), affichée à partir de 1200 px. */
  visibleFrom?: 'xl';
}

interface DataTableProps<T> {
  caption: string;
  rows: readonly T[];
  columns: readonly DataTableColumn<T>[];
  getRowId: (row: T) => string;
  /** Lien de la ligne : toute la ligne (ou la carte sur mobile) devient cliquable. Absent = lignes inertes. */
  getRowHref?: (row: T) => string;
  /** Libellé accessible du lien de ligne (ex. nom du client). */
  getRowLabel?: (row: T) => string;
  /** Carte affichée sur mobile (< 768 px) à la place du tableau. */
  renderCard: (row: T) => ReactNode;
  sort?: { key: string; order: SortOrder };
  onSortChange?: (key: string) => void;
  isLoading?: boolean;
  skeletonRows?: number;
}

function SortIcon({ active, order }: { active: boolean; order: SortOrder }) {
  const Icon = !active ? ArrowUpDown : order === 'asc' ? ArrowUp : ArrowDown;
  return <Icon aria-hidden className={cn('size-3.5', !active && 'opacity-50')} strokeWidth={2} />;
}

/** Le premier élément de chaque ligne est un vrai lien (clavier, lecteurs d'écran, nouvel onglet). */
export function DataTable<T>({
  caption,
  rows,
  columns,
  getRowId,
  getRowHref,
  getRowLabel,
  renderCard,
  sort,
  onSortChange,
  isLoading = false,
  skeletonRows = 8,
}: DataTableProps<T>) {
  if (isLoading) {
    return (
      <div aria-busy className="flex flex-col gap-3 p-4 md:p-5">
        {Array.from({ length: skeletonRows }, (_, index) => (
          <Skeleton key={index} className="h-10 w-full" />
        ))}
      </div>
    );
  }

  return (
    <>
      <ul className="divide-y divide-border-subtle md:hidden">
        {rows.map((row) => (
          // Le lien couvre la carte ; les éléments interactifs de la carte (téléphone…) portent
          // « pointer-events-auto » pour rester cliquables au-dessus (pas de lien dans un lien).
          <li
            key={getRowId(row)}
            className={cn('relative', getRowHref && 'transition-colors hover:bg-surface-alt')}
          >
            {getRowHref && (
              <Link
                to={getRowHref(row)}
                aria-label={getRowLabel?.(row)}
                className="absolute inset-0 focus-visible:-outline-offset-2"
              />
            )}
            <div className={cn('relative px-4 py-3.5', getRowHref && 'pointer-events-none')}>
              {renderCard(row)}
            </div>
          </li>
        ))}
      </ul>

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-border-subtle">
              {columns.map((column) => {
                const active = sort?.key === column.sortKey;
                const order = active && sort ? sort.order : 'asc';
                return (
                  <th
                    key={column.id}
                    scope="col"
                    aria-sort={active ? (order === 'asc' ? 'ascending' : 'descending') : undefined}
                    className={cn(
                      'h-11 px-3 text-xs font-semibold whitespace-nowrap text-text-secondary first:pl-5 last:pr-5 xl:px-5',
                      column.align === 'right' ? 'text-right' : 'text-left',
                      column.visibleFrom === 'xl' && 'hidden xl:table-cell',
                    )}
                  >
                    {column.sortKey && onSortChange ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (column.sortKey) onSortChange(column.sortKey);
                        }}
                        className={cn(
                          '-mx-1.5 inline-flex h-8 items-center gap-1.5 rounded-item px-1.5 transition-colors hover:text-text',
                          active && 'text-text',
                        )}
                      >
                        {column.header}
                        <SortIcon active={active} order={order} />
                      </button>
                    ) : (
                      column.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={getRowId(row)}
                className={cn(
                  'relative border-b border-border-subtle last:border-b-0',
                  getRowHref && 'transition-colors hover:bg-surface-alt',
                )}
              >
                {columns.map((column, index) => (
                  <td
                    key={column.id}
                    className={cn(
                      'h-14 px-3 align-middle text-text first:pl-5 last:pr-5 xl:px-5',
                      column.align === 'right' && 'text-right tabular-nums',
                      column.visibleFrom === 'xl' && 'hidden xl:table-cell',
                      column.className,
                    )}
                  >
                    {index === 0 && getRowHref ? (
                      <Link
                        to={getRowHref(row)}
                        className="font-semibold text-text after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ink"
                      >
                        {column.cell(row)}
                      </Link>
                    ) : (
                      column.cell(row)
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
