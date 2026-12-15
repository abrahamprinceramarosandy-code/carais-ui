import { type Discount, previewDocument, type PreviewLineInput } from '@/shared/lib/calc/document-totals';
import type { ProductOption } from '../api/types';
import {
  type DiscountChoice,
  type DocumentLineValues,
  linePreviewInput,
  parseDiscount,
  parsePercent,
} from '../schemas/document-schema';

/** Ligne reprenant la désignation, l'unité et le prix du produit (prix null si le rôle ne le voit pas). */
export function productLine(product: ProductOption): DocumentLineValues {
  return {
    productId: product.id,
    description: product.name,
    quantity: '1',
    unitLabel: product.unit.name,
    unitPrice: product.salePrice ?? null,
    discountType: '',
    discount: '',
    vatRate: '',
  };
}

/** Ligne libre (transport, service…) : désignation et prix à saisir. */
export function freeLine(): DocumentLineValues {
  return {
    productId: null,
    description: '',
    quantity: '1',
    unitLabel: '',
    unitPrice: null,
    discountType: '',
    discount: '',
    vatRate: '',
  };
}

export interface EditorPreviewOptions {
  products: ReadonlyMap<string, ProductOption>;
  vatSubject: boolean;
  /** Taux de l'entreprise, pour une ligne sans taux ni produit qui en a un. */
  defaultVat: number | null;
  decimals: number;
  discountType: DiscountChoice;
  discount: string;
}

export interface EditorPreview {
  subtotal: number;
  discountAmount: number;
  /** null si un taux de TVA est inconnu. */
  vatAmount: number | null;
  total: number | null;
  globalDiscount: Discount | null;
  /** Sous-total HT de chaque ligne, null tant qu'elle est incomplète. */
  lineTotals: (number | null)[];
}

/**
 * Aperçu des montants pendant la saisie (règles de l'API, voir shared/lib/calc/document-totals). Les lignes
 * incomplètes sont ignorées. Entreprise non assujettie : ni TVA ni taux.
 */
export function previewEditor(
  lines: readonly Partial<DocumentLineValues>[],
  { products, vatSubject, defaultVat, decimals, discountType, discount }: EditorPreviewOptions,
): EditorPreview {
  const inputs = lines.map((line) => {
    const product = line.productId ? products.get(line.productId) : undefined;
    const vatRate = vatSubject ? (parsePercent(line.vatRate ?? '') ?? product?.vatRate ?? defaultVat) : 0;
    return linePreviewInput(
      {
        productId: line.productId ?? null,
        description: line.description ?? '',
        quantity: line.quantity ?? '',
        unitLabel: line.unitLabel ?? '',
        unitPrice: line.unitPrice ?? null,
        discountType: line.discountType ?? '',
        discount: line.discount ?? '',
        vatRate: line.vatRate ?? '',
      },
      decimals,
      vatRate,
    );
  });
  const complete = inputs.filter((line): line is PreviewLineInput => line !== null);
  const globalDiscount = parseDiscount(discountType, discount, decimals) ?? null;
  const preview = previewDocument(complete, globalDiscount);
  let previewIndex = 0;
  const lineTotals = inputs.map((line) =>
    line === null ? null : (preview.lines[previewIndex++]?.subtotal ?? null),
  );
  return {
    subtotal: preview.subtotal,
    discountAmount: preview.discountAmount,
    vatAmount: vatSubject ? preview.vatAmount : 0,
    total: vatSubject ? preview.total : preview.subtotal - preview.discountAmount,
    globalDiscount,
    lineTotals,
  };
}
