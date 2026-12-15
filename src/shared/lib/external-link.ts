/** Lien reçu de l'API (WhatsApp, invitation) : https seulement, jamais `javascript:` ni `data:`. */
export function isHttpsUrl(value: string | null | undefined): value is string {
  return value != null && URL.canParse(value) && new URL(value).protocol === 'https:';
}

/**
 * Fenêtre ouverte pendant le clic (plus tard, le navigateur la bloque), remplie quand la réponse arrive.
 * `opener` coupé : la page ouverte ne peut pas rediriger Carais.
 */
export function openPendingWindow(): Window | null {
  const target = window.open('', '_blank');
  if (target) target.opener = null;
  return target;
}
