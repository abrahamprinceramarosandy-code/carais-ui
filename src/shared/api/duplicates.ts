import type { ApiError } from './errors';
import type { components } from './schema';

/**
 * Doublon d'un 409 « client semblable » ou « fournisseur semblable », ramené à la forme du client : un fournisseur
 * sans téléphone a `phone` vide.
 */
export type DuplicateRecord = components['schemas']['DuplicateCustomerDto'];

function isDuplicate(value: unknown): value is { id: string; name: string; phone?: unknown } {
  if (typeof value !== 'object' || value === null) return false;
  return 'id' in value && typeof value.id === 'string' && 'name' in value && typeof value.name === 'string';
}

/** Doublons lisibles d'une erreur 409 ; les entrées de forme inattendue sont ignorées. */
export function readDuplicates(error: ApiError): DuplicateRecord[] {
  return error.duplicates.filter(isDuplicate).map((duplicate) => ({
    id: duplicate.id,
    name: duplicate.name,
    phone: typeof duplicate.phone === 'string' ? duplicate.phone : '',
  }));
}
