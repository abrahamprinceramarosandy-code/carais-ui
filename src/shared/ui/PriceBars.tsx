import { cn } from '@/shared/lib/cn';

export interface PriceBar {
  id: string;
  /** Sous la barre (« avril », « offre actuelle »). */
  label: string;
  value: number;
  /** Barre mise en avant (offre actuelle). */
  highlight?: boolean;
}

interface PriceBarsProps {
  /** Titre accessible du graphique ; les valeurs sont aussi lisibles en texte. */
  caption: string;
  bars: readonly PriceBar[];
  format: (value: number) => string;
}

/**
 * Petit graphique en barres : hauteur proportionnelle au plus grand
 * prix, valeur écrite au-dessus de chaque barre. Un tableau masqué reprend les valeurs pour les lecteurs d'écran.
 */
export function PriceBars({ caption, bars, format }: PriceBarsProps) {
  const max = Math.max(...bars.map((bar) => bar.value), 1);
  return (
    <figure className="flex flex-col gap-3">
      <div aria-hidden className="flex items-end gap-2 md:gap-3">
        {bars.map((bar) => (
          <div key={bar.id} className="flex min-w-0 flex-1 flex-col gap-1.5 md:w-28 md:flex-none">
            <span
              className={cn(
                'truncate text-xs tabular-nums',
                bar.highlight ? 'font-bold text-text' : 'text-text-secondary',
              )}
            >
              {format(bar.value)}
            </span>
            {/* Zone de hauteur fixe : la barre y prend une hauteur relative au plus grand prix (8 % au moins) */}
            <span className="flex h-24 items-end">
              <span
                className={cn('w-full rounded-item', bar.highlight ? 'bg-brand' : 'bg-border-alt')}
                style={{ height: `${String(Math.max(8, Math.round((bar.value / max) * 100)))}%` }}
              />
            </span>
            <span
              className={cn(
                'truncate text-xs',
                bar.highlight ? 'font-semibold text-text' : 'text-text-secondary',
              )}
            >
              {bar.label}
            </span>
          </div>
        ))}
      </div>
      <table className="sr-only">
        <caption>{caption}</caption>
        <tbody>
          {bars.map((bar) => (
            <tr key={bar.id}>
              <th scope="row">{bar.label}</th>
              <td>{format(bar.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
