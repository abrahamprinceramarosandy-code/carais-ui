import { ApiError } from '@/shared/api/errors';

/**
 * 404, ou 400 pour un identifiant mal formé dans l'URL (l'API exige un UUID) :
 * dans les deux cas, le document est introuvable.
 */
export function isDocumentNotFound(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 404 || error.status === 400);
}
