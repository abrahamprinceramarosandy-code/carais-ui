/**
 * Lecture et validation de import.meta.env (variables VITE_*).
 * Volontairement sans Zod : ce module est chargé au démarrage (budget JS initial).
 */
function readString(name: string, fallback?: string): string {
  const raw: unknown = import.meta.env[name];
  if (typeof raw === 'string') return raw.trim();
  if (fallback !== undefined) return fallback;
  throw new Error(`Configuration invalide (.env) : ${name} est obligatoire.`);
}

function readUrlOrEmpty(name: string): string {
  const value = readString(name, '');
  if (value === '') return value; // vide = même origine (proxy Vite)
  if (!URL.canParse(value)) throw new Error(`Configuration invalide (.env) : ${name} n'est pas une URL.`);
  return value.replace(/\/+$/, '');
}

const appName = readString('VITE_APP_NAME');
if (appName === '') throw new Error('Configuration invalide (.env) : VITE_APP_NAME est vide.');

const defaultCountry = readString('VITE_DEFAULT_COUNTRY', 'MG').toUpperCase();
if (!/^[A-Z]{2}$/.test(defaultCountry)) {
  throw new Error('Configuration invalide (.env) : VITE_DEFAULT_COUNTRY doit être un code pays à 2 lettres.');
}

export const env = {
  appName,
  /** Origine de l'API, sans /api/v1 (les chemins de la spec l'incluent). */
  apiBaseUrl: readUrlOrEmpty('VITE_API_BASE_URL'),
  defaultCountry,
  /** Contact commercial affiché sous le formulaire de connexion (masqué si vide). */
  supportContact: readString('VITE_SUPPORT_CONTACT', ''),
} as const;
