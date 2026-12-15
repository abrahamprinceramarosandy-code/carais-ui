import { useState } from 'react';
import { ApiError } from '@/shared/api/errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useCountLine } from '../api/mutations';
import type { CountLineInput, InventoryLine } from '../api/types';

/** Copie d'un dictionnaire sans une clé (état immuable). */
function withoutKey<V>(record: Readonly<Record<string, V>>, key: string): Record<string, V> {
  return Object.fromEntries(Object.entries(record).filter(([entry]) => entry !== key));
}

/**
 * Enregistrement ligne par ligne d'un inventaire : lignes en cours d'envoi et erreur de chaque ligne. Un comptage
 * saisi part tout de suite (rien ne se perd en quittant la page) ; un écart garde le motif déjà choisi, et l'API
 * n'exige le motif qu'à la validation.
 */
export function useInventoryCounting(inventoryId: string) {
  const getErrorMessage = useErrorMessage();
  const countLine = useCountLine(inventoryId);
  const [savingIds, setSavingIds] = useState<ReadonlySet<string>>(new Set());
  const [errors, setErrors] = useState<Readonly<Record<string, string>>>({});

  const save = async (line: InventoryLine, body: CountLineInput) => {
    setSavingIds((current) => new Set(current).add(line.id));
    setErrors((current) => withoutKey(current, line.id));
    try {
      await countLine.mutateAsync({ lineId: line.id, body });
    } catch (error) {
      // 422 (motif manquant, inventaire terminé…) : message de l'API sous la ligne
      const message =
        error instanceof ApiError
          ? (error.fieldErrors.reason?.[0] ?? getErrorMessage(error))
          : getErrorMessage(error);
      setErrors((current) => ({ ...current, [line.id]: message }));
    } finally {
      setSavingIds((current) => {
        const next = new Set(current);
        next.delete(line.id);
        return next;
      });
    }
  };

  const onCommit = (line: InventoryLine, value: number | null) => {
    if (value === null) return; // une ligne enregistrée ne peut pas être « décomptée »
    const difference = Math.round((value - line.theoreticalQuantity) * 1000) / 1000;
    void save(
      line,
      difference !== 0 && line.reason
        ? { countedQuantity: value, reason: line.reason }
        : { countedQuantity: value },
    );
  };

  const onReason = (line: InventoryLine, reason: string) => {
    const value = line.countedQuantity;
    if (value == null) return;
    void save(line, { countedQuantity: value, reason });
  };

  return { savingIds, errors, onCommit, onReason };
}
