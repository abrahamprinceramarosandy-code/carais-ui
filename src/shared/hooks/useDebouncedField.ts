import { useEffect, useEffectEvent, useState } from 'react';
import { useDebouncedValue } from './useDebouncedValue';

/**
 * Champ texte relié à une valeur externe (URL) avec temporisation de 300 ms :
 * la saisie est immédiate, la valeur n'est validée qu'une fois la frappe arrêtée.
 * Si la valeur externe change (« Effacer les filtres »), le champ suit.
 */
export function useDebouncedField(value: string, commit: (value: string) => void, delayMs = 300) {
  const [text, setText] = useState(value);
  const [synced, setSynced] = useState(value);
  if (value !== synced) {
    setSynced(value);
    setText(value);
  }

  const debounced = useDebouncedValue(text, delayMs);
  const onSettled = useEffectEvent((next: string) => {
    commit(next);
  });

  useEffect(() => {
    // On attend que la frappe soit terminée (debounced === text) avant de valider
    const next = debounced.trim();
    if (debounced === text && next !== value) onSettled(next);
  }, [debounced, text, value]);

  return [text, setText] as const;
}
