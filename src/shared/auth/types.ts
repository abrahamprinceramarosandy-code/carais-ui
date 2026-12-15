import type { components } from '@/shared/api/schema';

export type AuthUser = components['schemas']['AuthUserDto'];
export type Role = components['schemas']['UserRole'];

/** Pourquoi la session s'est terminée : décide de la redirection et du message affiché. */
export type SessionEndReason = 'logout' | 'logoutAll' | 'idle' | 'expired';

export type Session = { user: AuthUser } | { user: null; reason: SessionEndReason | null };
