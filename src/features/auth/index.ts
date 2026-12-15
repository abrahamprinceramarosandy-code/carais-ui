import type { RouteObject } from 'react-router';
import { lazyPage } from '@/shared/router/lazy-page';

/** Routes réservées aux visiteurs non connectés (redirigés vers l'accueil sinon). */
export const guestRoutes: RouteObject[] = [
  {
    path: 'connexion',
    lazy: lazyPage(() => import('./pages/LoginPage')),
  },
];

/** Routes accessibles connecté ou non (lien reçu par SMS, e-mail ou WhatsApp). */
export const publicAuthRoutes: RouteObject[] = [
  {
    path: 'mot-de-passe-oublie',
    lazy: lazyPage(() => import('./pages/ForgotPasswordPage')),
  },
  {
    // Lien construit par l'API : /invitation?token=…
    path: 'invitation',
    lazy: lazyPage(() => import('./pages/InvitationPage')),
  },
  {
    path: 'invitation/:token',
    lazy: lazyPage(() => import('./pages/InvitationPage')),
  },
];

/** Routes de la coquille connectée (tous les rôles). */
export const accountRoutes: RouteObject[] = [
  {
    path: 'profil',
    lazy: lazyPage(() => import('./pages/ProfilePage')),
  },
];
