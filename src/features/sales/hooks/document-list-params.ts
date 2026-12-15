import { LIST_PAGE_SIZE, readIsoDate, readPage } from '@/shared/lib/url-list';

/** État d'une liste de documents de vente, gardé dans l'URL (liens partageables, retour arrière). */
export interface DocumentListState<S extends string> {
  q: string;
  page: number;
  /** Filtre d'état (valeur de l'API, ou valeur propre à l'écran comme « en retard ») ; '' = tous. */
  status: S | '';
  salesRepId: string;
  /** Période sur la date du document, « AAAA-MM-JJ ». */
  from: string;
  to: string;
}

/**
 * Codec d'URL en français (?q=&page=&statut=&commercial=&du=&au=) pour une liste de documents.
 * `statusToUrl` donne le mot de l'URL de chaque état (« livree », « en-retard »…).
 */
export function documentListCodec<S extends string>(statusToUrl: Record<S, string>) {
  const isStatus = (key: string): key is S => Object.hasOwn(statusToUrl, key);
  const statuses = Object.keys(statusToUrl).filter(isStatus);
  const defaults: DocumentListState<S> = { q: '', page: 1, status: '', salesRepId: '', from: '', to: '' };

  return {
    defaults,
    statuses,
    parse(params: URLSearchParams): DocumentListState<S> {
      const statusParam = params.get('statut');
      return {
        q: params.get('q')?.trim() ?? '',
        page: readPage(params),
        status: statuses.find((status) => statusToUrl[status] === statusParam) ?? '',
        salesRepId: params.get('commercial') ?? '',
        from: readIsoDate(params.get('du')),
        to: readIsoDate(params.get('au')),
      };
    },
    serialize(state: DocumentListState<S>): URLSearchParams {
      const params = new URLSearchParams();
      if (state.q) params.set('q', state.q);
      if (state.page > 1) params.set('page', String(state.page));
      if (state.status) params.set('statut', statusToUrl[state.status]);
      if (state.salesRepId) params.set('commercial', state.salesRepId);
      if (state.from) params.set('du', state.from);
      if (state.to) params.set('au', state.to);
      return params;
    },
    hasFilters(state: DocumentListState<S>): boolean {
      return Boolean(state.q || state.status || state.salesRepId || state.from || state.to);
    },
  };
}

/** Paramètres communs aux listes de l'API (sans l'état, propre à chaque document). */
export function baseListQuery<S extends string>(state: DocumentListState<S>, { withSalesRep = true } = {}) {
  return {
    page: state.page,
    pageSize: LIST_PAGE_SIZE,
    ...(state.q ? { q: state.q } : {}),
    ...(withSalesRep && state.salesRepId ? { salesRepId: state.salesRepId } : {}),
    ...(state.from ? { from: state.from } : {}),
    ...(state.to ? { to: state.to } : {}),
  };
}
