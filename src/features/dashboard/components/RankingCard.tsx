import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { cn } from '@/shared/lib/cn';
import { Card } from '@/shared/ui/Card';
import { Skeleton } from '@/shared/ui/Skeleton';
import { RetryLine } from './RetryLine';

export interface RankingRow {
  id: string;
  name: string;
  /** Fiche ou liste détaillée ; vide = pas de lien (« Sans commercial »). */
  to: string;
  /** Montant formaté (« 3 400 000 Ar »). */
  value: string;
  detail?: string;
}

interface RankingCardProps {
  title: string;
  rows: readonly RankingRow[] | undefined;
  isPending: boolean;
  isError: boolean;
  /** Ancienne période affichée pendant le chargement de la nouvelle. */
  isPlaceholder?: boolean;
  errorMessage: string;
  onRetry: () => void;
}

/** Top 5 de la période : rang, nom vers la fiche, montant. */
export function RankingCard({
  title,
  rows,
  isPending,
  isError,
  isPlaceholder,
  errorMessage,
  onRetry,
}: RankingCardProps) {
  const { t } = useTranslation('dashboard');
  let body;
  if (isPending) {
    body = (
      <div aria-busy className="flex flex-col gap-3">
        <Skeleton className="h-6 w-full" />
        <Skeleton className="h-6 w-full" />
        <Skeleton className="h-6 w-full" />
      </div>
    );
  } else if (isError && !rows) {
    body = null;
  } else if (!rows || rows.length === 0) {
    body = <p className="text-sm text-text-secondary">{t('top.empty')}</p>;
  } else {
    body = (
      <ol className={cn('flex flex-col gap-1 transition-opacity', isPlaceholder && 'opacity-60')}>
        {rows.map((row, index) => (
          <li key={row.id} className="flex min-h-11 items-center justify-between gap-3">
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-md text-text">
                {/* Rang déjà annoncé par la liste numérotée */}
                <span
                  aria-hidden
                  className="text-text-secondary tabular-nums"
                >{`${String(index + 1)}. `}</span>
                {row.to ? (
                  <Link to={row.to} className="hover:underline">
                    {row.name}
                  </Link>
                ) : (
                  row.name
                )}
              </span>
              {row.detail && <span className="text-xs text-text-secondary">{row.detail}</span>}
            </span>
            <span className="shrink-0 font-semibold text-text tabular-nums">{row.value}</span>
          </li>
        ))}
      </ol>
    );
  }

  return (
    <Card className="flex flex-col">
      <div className="flex flex-col gap-3 p-4 md:p-5">
        <h2 className="text-base font-semibold text-text">{title}</h2>
        {body}
      </div>
      {isError && <RetryLine message={errorMessage} onRetry={onRetry} />}
    </Card>
  );
}
