import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import auth from './locales/fr/auth.json';
import common from './locales/fr/common.json';

export const defaultNS = 'common';

// JS initial : seulement les textes communs et ceux de la connexion (budget 300 Ko, cahier §3.2)
void i18n.use(initReactI18next).init({
  lng: 'fr',
  fallbackLng: 'fr',
  ns: ['common', 'auth'],
  defaultNS,
  resources: { fr: { common, auth } },
  partialBundledLanguages: true, // les autres espaces arrivent avec loadAppNamespaces
  initAsync: false, // ressources embarquées : initialisation synchrone
  interpolation: { escapeValue: false }, // React échappe déjà le contenu
  returnNull: false,
});

let appNamespaces: Promise<void> | null = null;

/**
 * Textes des modules (clients, ventes, stock…), chargés une fois avec la coquille de l'application connectée
 * (app/router.tsx), en même temps que l'écran demandé : aucun écran ne s'affiche avant ses textes.
 */
export function loadAppNamespaces(): Promise<void> {
  appNamespaces ??= import('./app-locales')
    .then(({ appLocales }) => {
      for (const [namespace, bundle] of Object.entries(appLocales)) {
        i18n.addResourceBundle('fr', namespace, bundle, true, true);
      }
    })
    .catch((error: unknown) => {
      // Échec (hors connexion…) : nouvel essai au prochain écran, l'erreur est affichée par la route
      appNamespaces = null;
      throw error;
    });
  return appNamespaces;
}

export { i18n };
