import { z } from 'zod';

/** Contrôle léger côté front (l'API normalise et valide le numéro) : au moins 9 chiffres. */
export function isPlausiblePhone(value: string): boolean {
  return /^[+\d\s().-]+$/.test(value) && (value.match(/\d/g)?.length ?? 0) >= 9;
}

/** Champ facultatif : vide, ou adresse e-mail valide. */
export function isEmailOrEmpty(value: string): boolean {
  return value === '' || z.email().safeParse(value).success;
}

/** Champ texte facultatif : une saisie vide est envoyée à null (effacée côté API). */
export function emptyToNull(value: string): string | null {
  return value === '' ? null : value;
}
