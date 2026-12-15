import type { StatusKey } from '@/shared/ui/status/status-map';
import type { MovementType } from '../api/types';

/** Badge de chaque type de mouvement (tableau et export CSV). */
export const MOVEMENT_TYPE_BADGE: Record<MovementType, StatusKey> = {
  IN: 'movementIn',
  OUT: 'movementOut',
  ADJUSTMENT: 'movementAdjustment',
  INVENTORY: 'movementInventory',
  INITIAL: 'movementInitial',
};
