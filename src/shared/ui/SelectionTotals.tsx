/**
 * Totaux de toute la sélection (toutes pages), calculés par l'API : une ligne en gras et une précision
 * sur ce qui est compté. Pied d'une liste paginée.
 */
export function SelectionTotals({ summary, hint }: { summary: string; hint: string }) {
  return (
    <div className="flex flex-col gap-0.5 border-t border-border-subtle px-4 py-3 md:px-5">
      <p className="text-md font-semibold text-text tabular-nums">{summary}</p>
      <p className="text-xs text-text-secondary">{hint}</p>
    </div>
  );
}
