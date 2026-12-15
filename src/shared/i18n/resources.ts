import { appLocales } from './app-locales';
import auth from './locales/fr/auth.json';
import common from './locales/fr/common.json';

/**
 * Toutes les ressources : types des clés (i18next.d.ts) et tests (src/test/setup.ts). L'application, elle, ne les
 * importe pas d'un bloc (voir index.ts).
 */
export const resources = {
  fr: { common, auth, ...appLocales },
} as const;
