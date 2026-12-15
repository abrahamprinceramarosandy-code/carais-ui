import type { ComponentType } from 'react';
import type { LazyRouteFunction, RouteObject } from 'react-router';

/**
 * Route chargée à la demande. Forme fonction de `lazy`, pas la forme objet (`lazy: { Component }`) : avec celle-ci,
 * React Router 8.4 ignore l'échec du chargement (hors connexion, nouvelle version déployée) et affiche une page
 * blanche au lieu de la page d'erreur.
 */
export function lazyPage(load: () => Promise<{ default: ComponentType }>): LazyRouteFunction<RouteObject> {
  return async () => ({ Component: (await load()).default });
}
