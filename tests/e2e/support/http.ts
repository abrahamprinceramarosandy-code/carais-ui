import type { Route } from '@playwright/test';

export function paginate<T>(items: readonly T[], url: URL) {
  const page = Number(url.searchParams.get('page') ?? '1');
  const pageSize = Number(url.searchParams.get('pageSize') ?? '20');
  return { items: items.slice((page - 1) * pageSize, page * pageSize), total: items.length, page, pageSize };
}

/** Compteurs par statut des listes de documents (`counts` de l'API), sur tous les documents simulés. */
export function statusCounts<S extends string>(
  items: readonly { status: S }[],
  statuses: readonly S[],
): Record<S | 'all', number> {
  const counts = { all: items.length } as Record<S | 'all', number>;
  for (const status of statuses) counts[status] = items.filter((item) => item.status === status).length;
  return counts;
}

export function matches(text: string, q: string | null) {
  return !q || text.toLowerCase().includes(q.toLowerCase());
}

/** En-têtes CORS pour l'origine du front testé (build servi sur 4173, ou serveur de dev sur 5173). */
export function cors(route: Route) {
  return {
    'access-control-allow-origin': route.request().headers().origin ?? 'http://localhost:4173',
    'access-control-allow-credentials': 'true',
  };
}

export function json(route: Route, status: number, body?: unknown) {
  return route.fulfill({
    status,
    contentType: 'application/json',
    headers: cors(route),
    body: body === undefined ? '' : JSON.stringify(body),
  });
}

export function error(route: Route, status: number, message: string, errors?: Record<string, string[]>) {
  return json(route, status, { statusCode: status, message, ...(errors ? { errors } : {}) });
}

/** PDF minimal (le contenu n'est pas vérifié par les parcours). */
export function pdf(route: Route) {
  return route.fulfill({
    status: 200,
    contentType: 'application/pdf',
    headers: cors(route),
    body: '%PDF-1.4\n%%EOF',
  });
}
