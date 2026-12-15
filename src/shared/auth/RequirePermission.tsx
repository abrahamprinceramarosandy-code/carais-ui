import { Outlet } from 'react-router';
import { ForbiddenState } from '@/shared/ui/ForbiddenState';
import { canAny, type Permission } from './permissions';
import { homePathFor } from './redirect';
import { useCurrentUser } from './session';

/** Affiche « Accès réservé » si le rôle n'a aucune des permissions. */
export function RequirePermission({ anyOf }: { anyOf: readonly Permission[] }) {
  const user = useCurrentUser();
  if (!canAny(user.role, anyOf)) return <ForbiddenState homePath={homePathFor(user.role)} />;
  return <Outlet />;
}
