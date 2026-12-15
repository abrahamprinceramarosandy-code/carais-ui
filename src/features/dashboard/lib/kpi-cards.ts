/**
 * Indicateurs de l'accueil (cartes). L'ordre est celui de l'écran ; les 8 cartes du cahier (§6.8) sont affichées par
 * défaut, les autres (retour du testeur, 24/11) se choisissent avec « Choisir les indicateurs ». Toutes les valeurs
 * viennent de `GET /dashboard`.
 */
export const KPI_IDS = [
  'revenue',
  'collect',
  'revenueWithTax',
  'collected',
  'margin',
  'invoiceCount',
  'averageInvoice',
  'overCreditLimit',
  'restock',
  'stockValue',
  'activeProducts',
  'purchases',
  'purchasesReceived',
  'ordersToReceive',
  'receiptsValidated',
  'openOrders',
  'quotes',
] as const;

export type KpiId = (typeof KPI_IDS)[number];

/** Section de `GET /dashboard` dont la carte dépend (absente pour certains rôles). */
export type KpiGroup = 'sales' | 'stock' | 'purchases';

export const KPI_GROUPS = ['sales', 'stock', 'purchases'] as const satisfies readonly KpiGroup[];

export const KPI_GROUP: Record<KpiId, KpiGroup> = {
  revenue: 'sales',
  collect: 'sales',
  revenueWithTax: 'sales',
  collected: 'sales',
  margin: 'sales',
  invoiceCount: 'sales',
  averageInvoice: 'sales',
  overCreditLimit: 'sales',
  restock: 'stock',
  stockValue: 'stock',
  activeProducts: 'stock',
  purchases: 'purchases',
  purchasesReceived: 'purchases',
  ordersToReceive: 'purchases',
  receiptsValidated: 'purchases',
  openOrders: 'sales',
  quotes: 'sales',
};

const DEFAULT_VISIBLE: ReadonlySet<KpiId> = new Set<KpiId>([
  'revenue',
  'collect',
  'margin',
  'restock',
  'stockValue',
  'purchases',
  'openOrders',
  'quotes',
]);

/**
 * Choix de la personne : seulement les cartes qu'elle a cochées ou décochées. Une carte ajoutée plus tard suit donc
 * sa valeur par défaut.
 */
export type KpiChoices = Partial<Record<KpiId, boolean>>;

export function isDefaultKpi(id: KpiId): boolean {
  return DEFAULT_VISIBLE.has(id);
}

export function isKpiVisible(id: KpiId, choices: KpiChoices): boolean {
  return choices[id] ?? isDefaultKpi(id);
}

const isKpiId = (value: string): value is KpiId => (KPI_IDS as readonly string[]).includes(value);

/** Lecture tolérante du choix enregistré : texte absent, illisible ou d'une autre version → valeurs par défaut. */
export function parseKpiChoices(raw: string | null): KpiChoices {
  if (!raw) return {};
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {};
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {};
  const choices: KpiChoices = {};
  for (const [key, value] of Object.entries(parsed)) {
    if (isKpiId(key) && typeof value === 'boolean') choices[key] = value;
  }
  return choices;
}

/** N'enregistre que les écarts avec les valeurs par défaut. */
export function withKpiChoice(choices: KpiChoices, id: KpiId, visible: boolean): KpiChoices {
  const next: KpiChoices = {};
  for (const key of KPI_IDS) {
    const value = key === id ? visible : choices[key];
    if (value !== undefined && value !== isDefaultKpi(key)) next[key] = value;
  }
  return next;
}

/** Ce que la personne peut voir : sections renvoyées par l'API pour son rôle, droits du cahier (§2.1). */
export interface KpiAccess {
  sales: boolean;
  /** Marge brute : administrateur seulement. */
  margin: boolean;
  stock: boolean;
  /** Valeur du stock : au prix d'achat, masquée au commercial. */
  stockValue: boolean;
  purchases: boolean;
  /** CA TTC : seulement s'il dit autre chose que le CA (entreprise assujettie ou ventes avec TVA). */
  revenueWithTax: boolean;
}

/** Cartes proposées à la personne, dans l'ordre de l'écran. */
export function availableKpis(access: KpiAccess): KpiId[] {
  return KPI_IDS.filter((id) => {
    if (id === 'margin') return access.margin;
    if (id === 'stockValue') return access.stockValue;
    if (id === 'revenueWithTax') return access.revenueWithTax;
    return access[KPI_GROUP[id]];
  });
}
