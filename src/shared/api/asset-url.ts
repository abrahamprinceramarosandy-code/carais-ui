import { env } from '@/shared/config/env';

/**
 * Fichier servi par l'API (logo de l'entreprise…) : l'API renvoie un chemin relatif (« /api/v1/company/logo?v=… »)
 * à résoudre sur son origine. Une adresse complète est gardée telle quelle.
 */
export function resolveApiAssetUrl(path: string, baseUrl: string = env.apiBaseUrl): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${baseUrl.replace(/\/+$/, '')}${path.startsWith('/') ? '' : '/'}${path}`;
}
