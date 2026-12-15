import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { cn } from '@/shared/lib/cn';
import { Skeleton } from './Skeleton';

export type KpiTone = 'default' | 'success' | 'danger';

interface KpiCardProps {
  label: string;
  /** Valeur principale (« 18 400 000 », « 6 produits »). */
  value: string;
  /** Devise ou unité, plus petite (« Ar »). */
  unit?: string;
  /** Valeur abrégée avec son unité sur téléphone, pour une carte étroite (« 18,4 M Ar »). */
  compactValue?: string;
  detail?: ReactNode;
  detailTone?: KpiTone;
  /** Liste détaillée vers laquelle mène la carte. */
  to: string;
  /** Mise en avant en bleu nuit (« À encaisser »), détail en or. */
  highlight?: boolean;
  /** Bouton visible sous le détail (même destination que la carte : masqué aux lecteurs d'écran). */
  cta?: ReactNode;
  className?: string;
}

const DETAIL_TONES: Record<KpiTone, string> = {
  default: 'text-text-secondary',
  success: 'font-semibold text-success-fg',
  danger: 'font-semibold text-danger-fg',
};

/**
 * Carte d'indicateur : libellé, grand montant, détail. Toute la carte mène à la liste détaillée
 * (le libellé est le lien, étendu à la carte).
 */
export function KpiCard({
  label,
  value,
  unit,
  compactValue,
  detail,
  detailTone = 'default',
  to,
  highlight = false,
  cta,
  className,
}: KpiCardProps) {
  const unitText = unit && <span className="ml-1 text-base font-semibold md:text-lg">{unit}</span>;
  return (
    <section
      className={cn(
        'relative flex min-w-0 flex-col gap-2 rounded-card border p-4 shadow-card transition-colors md:p-5',
        highlight
          ? 'border-ink bg-ink text-white hover:bg-ink-soft'
          : 'border-border bg-surface text-text hover:border-border-strong',
        className,
      )}
    >
      <h2 className={cn('text-sm font-medium', highlight ? 'text-ink-muted' : 'text-text-secondary')}>
        <Link
          to={to}
          className="after:absolute after:inset-0 after:rounded-card focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ink"
        >
          {label}
        </Link>
      </h2>
      <p className="text-2xl font-bold tracking-tight md:text-3xl">
        {compactValue ? (
          <>
            <span className="md:hidden">{compactValue}</span>
            <span className="hidden md:inline">
              {value}
              {unitText}
            </span>
          </>
        ) : (
          <>
            {value}
            {unitText}
          </>
        )}
      </p>
      {detail && (
        <p className={cn('text-sm', highlight ? 'font-semibold text-sand-light' : DETAIL_TONES[detailTone])}>
          {detail}
        </p>
      )}
      {cta && (
        <div aria-hidden className="relative mt-2">
          {cta}
        </div>
      )}
    </section>
  );
}

export function KpiCardSkeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn('flex flex-col gap-3 rounded-card border border-border bg-surface p-4 md:p-5', className)}
    >
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-8 w-40 max-w-full" />
      <Skeleton className="h-4 w-32 max-w-full" />
    </div>
  );
}
