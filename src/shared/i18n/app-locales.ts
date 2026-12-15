import collections from './locales/fr/collections.json';
import customers from './locales/fr/customers.json';
import dashboard from './locales/fr/dashboard.json';
import purchases from './locales/fr/purchases.json';
import sales from './locales/fr/sales.json';
import settings from './locales/fr/settings.json';
import stock from './locales/fr/stock.json';

/**
 * Textes des modules de l'application connectée : un seul fichier chargé avec la coquille (`loadAppNamespaces`),
 * hors du JS initial. Connexion, mot de passe oublié et invitation n'utilisent que `common` et `auth`.
 */
export const appLocales = { customers, stock, settings, sales, collections, purchases, dashboard };
