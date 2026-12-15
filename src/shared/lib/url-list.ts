/** 20 lignes par page, pagination serveur. */
export const LIST_PAGE_SIZE = 20;

export type SortOrder = 'asc' | 'desc';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** ?page= : entier ≥ 1, sinon 1. */
export function readPage(params: URLSearchParams): number {
  const page = Number.parseInt(params.get('page') ?? '', 10);
  return Number.isInteger(page) && page > 0 ? page : 1;
}

/** ?du= / ?au= : « AAAA-MM-JJ », sinon vide. */
export function readIsoDate(value: string | null): string {
  return value && ISO_DATE.test(value) ? value : '';
}

/** Mot de l'URL (« rupture ») → valeur de l'API (OUT) d'après `map` ; mot inconnu : `fallback`. */
export function fromUrl<T extends string>(
  map: Readonly<Record<T, string>>,
  value: string | null,
  fallback: T,
): T {
  const keys = Object.keys(map).filter((key): key is T => Object.hasOwn(map, key));
  return keys.find((key) => map[key] === value) ?? fallback;
}
