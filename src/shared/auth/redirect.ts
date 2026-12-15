import type { Role } from './types';

export const LOGIN_PATH = '/connexion';

/** Après « Se déconnecter de tous les appareils » (profil). */
export const LOGGED_OUT_EVERYWHERE_PATH = `${LOGIN_PATH}?motif=tous-les-appareils`;

/** Page d'arrivée après connexion selon le rôle. */
export function homePathFor(role: Role): string {
  switch (role) {
    case 'SALES':
      return '/ventes';
    case 'WAREHOUSE':
      return '/stock';
    case 'ADMIN':
    case 'MANAGER':
      return '/';
  }
}

/** Origine fictive : sert seulement à vérifier qu'un chemin reste sur le site, sans dépendre de `window`. */
const SAME_SITE = 'https://carais.invalid';

/**
 * Page demandée avant connexion (?redirect=) : chemin interne uniquement. Le navigateur retire tabulations et sauts
 * de ligne (« /%09/site.com » devient « //site.com ») : on juge donc l'URL telle qu'il la lira.
 */
export function safeRedirect(value: string | null | undefined): string | null {
  if (!value?.startsWith('/') || !URL.canParse(value, SAME_SITE)) return null;
  const url = new URL(value, SAME_SITE);
  if (url.origin !== SAME_SITE) return null;
  if (url.pathname === LOGIN_PATH || url.pathname.startsWith(`${LOGIN_PATH}/`)) return null;
  return `${url.pathname}${url.search}${url.hash}`;
}

export function loginPathWithRedirect(currentPath: string, reason?: 'idle' | 'expired'): string {
  const params = new URLSearchParams();
  const redirect = safeRedirect(currentPath);
  if (redirect && redirect !== '/') params.set('redirect', redirect);
  if (reason) params.set('motif', reason === 'idle' ? 'inactivite' : 'expiree');
  const query = params.toString();
  return query ? `${LOGIN_PATH}?${query}` : LOGIN_PATH;
}
