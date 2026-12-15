/**
 * Aperçu des montants d'un document de vente (devis, commande, facture) pendant la saisie.
 * Les montants de référence restent ceux renvoyés par l'API après l'enregistrement.
 *
 * Règles de l'API (vérifiées au franc près, voir docs/api.md) :
 * - brut de ligne = arrondi(quantité × prix unitaire) ;
 * - remise de ligne en % = arrondi(brut × % / 100) ; en montant, elle porte sur toute la ligne (plafonnée au brut) ;
 * - remise globale en % = arrondi(sous-total × % / 100) ; en montant, plafonnée au sous-total ;
 * - la remise globale est répartie au prorata des lignes, la TVA de chaque ligne est arrondie sur sa base remisée ;
 * - total = sous-total − remise globale + somme des TVA.
 * Arrondi au plus proche, demi vers le haut. Calculs en entiers exacts (BigInt) : aucun flottant sur un montant.
 */

export type DiscountKind = 'PERCENT' | 'AMOUNT';

export interface Discount {
  type: DiscountKind;
  /** Pourcentage (12.5 = 12,5 %) ou montant entier en plus petite unité. */
  value: number;
}

export interface PreviewLineInput {
  /** Jusqu'à 3 décimales (2.5 ; 0.333). */
  quantity: number;
  /** Entier, plus petite unité de la devise. */
  unitPrice: number;
  discount: Discount | null;
  /** Taux en % (20, 7, 5.5) ; null = inconnu (pas d'aperçu de TVA pour la ligne). */
  vatRate: number | null;
}

export interface PreviewLine {
  gross: number;
  discountAmount: number;
  /** HT après remise de ligne (lineSubtotal de l'API). */
  subtotal: number;
  /** null si le taux est inconnu. */
  vat: number | null;
}

export interface DocumentPreview {
  lines: PreviewLine[];
  subtotal: number;
  discountAmount: number;
  /** null si au moins un taux de TVA est inconnu. */
  vatAmount: number | null;
  /** null si la TVA est inconnue. */
  total: number | null;
}

const QUANTITY_SCALE = 1000n; // 3 décimales
const RATE_SCALE = 100n; // 2 décimales pour les pourcentages
const HUNDRED = 100n;

/** Entier de la valeur × échelle (2.5 × 1000 = 2500), sans erreur de flottant au-delà de l'échelle. */
function scaled(value: number, scale: bigint): bigint {
  return BigInt(Math.round(value * Number(scale)));
}

/** Division arrondie au plus proche, demi vers le haut (valeurs positives ou nulles). */
function divRound(numerator: bigint, denominator: bigint): bigint {
  if (denominator === 0n) return 0n;
  return (2n * numerator + denominator) / (2n * denominator);
}

function percentOf(base: bigint, percent: number): bigint {
  return divRound(base * scaled(percent, RATE_SCALE), HUNDRED * RATE_SCALE);
}

function applyDiscount(base: bigint, discount: Discount | null): bigint {
  if (!discount || discount.value <= 0) return 0n;
  if (discount.type === 'PERCENT') return percentOf(base, Math.min(discount.value, 100));
  const amount = BigInt(Math.trunc(discount.value));
  return amount > base ? base : amount;
}

export function previewLine(line: Omit<PreviewLineInput, 'vatRate'>): Omit<PreviewLine, 'vat'> {
  const gross = divRound(
    scaled(line.quantity, QUANTITY_SCALE) * BigInt(Math.trunc(line.unitPrice)),
    QUANTITY_SCALE,
  );
  const discount = applyDiscount(gross, line.discount);
  return { gross: Number(gross), discountAmount: Number(discount), subtotal: Number(gross - discount) };
}

export function previewDocument(
  lines: readonly PreviewLineInput[],
  globalDiscount: Discount | null,
): DocumentPreview {
  const computed = lines.map((line) => ({ ...previewLine(line), vatRate: line.vatRate }));
  const subtotal = computed.reduce((sum, line) => sum + BigInt(line.subtotal), 0n);
  const discount = applyDiscount(subtotal, globalDiscount);
  const afterDiscount = subtotal - discount;

  const withVat: PreviewLine[] = computed.map(({ vatRate, ...line }) => ({
    ...line,
    // Base remisée de la ligne = sous-total de ligne × (sous-total − remise) / sous-total
    vat:
      vatRate === null
        ? null
        : Number(
            divRound(
              BigInt(line.subtotal) * afterDiscount * scaled(vatRate, RATE_SCALE),
              subtotal * HUNDRED * RATE_SCALE,
            ),
          ),
  }));

  const vats = withVat.map((line) => line.vat);
  const vatAmount = vats.every((vat) => vat !== null) ? vats.reduce((sum, vat) => sum + vat, 0) : null;
  return {
    lines: withVat,
    subtotal: Number(subtotal),
    discountAmount: Number(discount),
    vatAmount,
    total: vatAmount === null ? null : Number(afterDiscount) + vatAmount,
  };
}
