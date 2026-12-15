export const PASSWORD_MIN_LENGTH = 8;

export type PasswordStrengthLevel = 'tooShort' | 'weak' | 'fair' | 'good' | 'strong';

export interface PasswordStrength {
  level: PasswordStrengthLevel;
  /** 0 (trop court) à 4 (excellent) : nombre de segments remplis dans l'indicateur. */
  score: 0 | 1 | 2 | 3 | 4;
}

/**
 * Indicateur de robustesse (aide à la saisie, pas une règle de sécurité :
 * le backend impose seulement 8 caractères minimum).
 */
export function passwordStrength(password: string): PasswordStrength {
  if (password.length < PASSWORD_MIN_LENGTH) return { level: 'tooShort', score: 0 };

  let points = 0;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) points += 1;
  if (/\d/.test(password)) points += 1;
  if (/[^A-Za-z0-9]/.test(password)) points += 1;
  if (password.length >= 12) points += 1;
  // Un seul caractère répété ou une suite de chiffres reste faible, quelle que soit la longueur
  if (/^(.)\1+$/.test(password) || /^\d+$/.test(password)) points = 0;

  if (points >= 4) return { level: 'strong', score: 4 };
  if (points === 3) return { level: 'good', score: 3 };
  if (points === 2) return { level: 'fair', score: 2 };
  return { level: 'weak', score: 1 };
}
