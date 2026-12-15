import { useState } from 'react';
import { type KpiChoices, type KpiId, parseKpiChoices, withKpiChoice } from '../lib/kpi-cards';

const STORAGE_PREFIX = 'carais:accueil-indicateurs:';

/** Le stockage peut être refusé (navigation privée, réglage du navigateur) : on garde alors le choix en mémoire. */
function readChoices(key: string): KpiChoices {
  try {
    return parseKpiChoices(window.localStorage.getItem(key));
  } catch {
    return {};
  }
}

function writeChoices(key: string, choices: KpiChoices) {
  try {
    if (Object.keys(choices).length === 0) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(choices));
  } catch {
    // Choix gardé pour cette visite seulement
  }
}

/**
 * Cartes choisies sur l'accueil, par personne et sur cet appareil (décision de Prince, 24/11 : aucun endpoint pour
 * l'enregistrer côté API). Seuls des noms de cartes sont gardés dans le navigateur, rien de sensible.
 */
export function useKpiChoices(userId: string) {
  const key = `${STORAGE_PREFIX}${userId}`;
  const [stored, setStored] = useState(() => ({ key, choices: readChoices(key) }));
  // Autre personne connectée dans le même onglet : on relit son choix
  const choices = stored.key === key ? stored.choices : readChoices(key);

  const save = (next: KpiChoices) => {
    setStored({ key, choices: next });
    writeChoices(key, next);
  };

  return {
    choices,
    setVisible: (id: KpiId, visible: boolean) => {
      save(withKpiChoice(choices, id, visible));
    },
    reset: () => {
      save({});
    },
  };
}
