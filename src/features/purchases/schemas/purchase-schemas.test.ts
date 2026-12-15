import type { TFunction } from 'i18next';
import { describe, expect, it } from 'vitest';
import type { PriceRequestLine, PurchaseOrderLine } from '../api/types';
import { createOfferSchema, offerToFormValues, toOfferPayload } from './offer-schema';
import { createPriceRequestSchema, EMPTY_PRICE_REQUEST, toPriceRequestPayload } from './price-request-schema';
import {
  createPurchaseOrderSchema,
  emptyPurchaseOrder,
  freeOrderLine,
  previewPurchaseOrder,
  purchaseOrderFieldPath,
  type PurchaseOrderLineValues,
  toPurchaseOrderPayload,
} from './purchase-order-schema';
import {
  createReceiptSchema,
  defaultReceipt,
  receiptChoices,
  toCreateReceiptPayload,
} from './receipt-schema';
import { createSupplierSchema, EMPTY_SUPPLIER, toSupplierPayload } from './supplier-schema';

const t = ((key: string) => key) as unknown as TFunction<'purchases'>;
const TODAY = '2026-10-20';
const issues = (result: { error?: { issues: { path: PropertyKey[]; message: string }[] } }) =>
  result.error?.issues.map((issue) => `${issue.path.join('.')}:${issue.message}`) ?? [];

describe('fournisseur', () => {
  it('seule la raison sociale est obligatoire ; téléphone et e-mail contrôlés s’ils sont saisis', () => {
    const schema = createSupplierSchema(t);
    expect(issues(schema.safeParse({ ...EMPTY_SUPPLIER, name: 'Ets Rabe' }))).toEqual([]);
    expect(issues(schema.safeParse({ ...EMPTY_SUPPLIER, name: ' ', phone: '12', email: 'x@' }))).toEqual([
      'name:suppliers.validation.nameRequired',
      'phone:suppliers.validation.phoneFormat',
      'email:suppliers.validation.emailFormat',
    ]);
  });

  it('champs vides envoyés à null', () => {
    expect(toSupplierPayload({ ...EMPTY_SUPPLIER, name: 'Ets Rabe', city: 'Toamasina' })).toEqual({
      name: 'Ets Rabe',
      phone: null,
      email: null,
      address: null,
      city: 'Toamasina',
      nif: null,
      stat: null,
      paymentTermId: null,
      notes: null,
    });
  });
});

describe('demande de prix', () => {
  const line = { productId: 'p1', name: 'Ciment 50 kg', reference: 'CIM50', unit: 'Sac', quantity: '200' };

  it('exige un produit, une quantité positive, un fournisseur ; date limite non passée', () => {
    const schema = createPriceRequestSchema(t, TODAY);
    expect(issues(schema.safeParse({ ...EMPTY_PRICE_REQUEST, responseDeadline: '2026-10-19' }))).toEqual([
      'lines:priceRequests.validation.linesRequired',
      'suppliers:priceRequests.validation.suppliersRequired',
      'responseDeadline:priceRequests.validation.deadlinePast',
    ]);
    expect(
      issues(
        schema.safeParse({
          ...EMPTY_PRICE_REQUEST,
          lines: [{ ...line, quantity: '0' }],
          suppliers: [{ id: 's1', name: 'Ets Rabe' }],
        }),
      ),
    ).toEqual(['lines.0.quantity:priceRequests.validation.quantity']);
  });

  it('envoie les produits, quantités décimales et identifiants des fournisseurs', () => {
    expect(
      toPriceRequestPayload({
        lines: [line, { ...line, productId: 'p2', quantity: '2,5' }],
        suppliers: [
          { id: 's1', name: 'Ets Rabe' },
          { id: 's2', name: 'Tana Sud' },
        ],
        responseDeadline: '2026-10-25',
        notes: '',
      }),
    ).toEqual({
      lines: [
        { productId: 'p1', quantity: 200 },
        { productId: 'p2', quantity: 2.5 },
      ],
      supplierIds: ['s1', 's2'],
      responseDeadline: '2026-10-25',
      notes: null,
    });
  });
});

describe('réponse d’un fournisseur', () => {
  const lines: PriceRequestLine[] = [
    { id: 'l1', product: { id: 'p1', reference: 'CIM50', name: 'Ciment 50 kg', unit: 'Sac' }, quantity: 200 },
    { id: 'l2', product: { id: 'p2', reference: 'FER10', name: 'Fer 10 mm', unit: 'Barre' }, quantity: 150 },
  ];

  it('au moins un prix ; un produit vide n’est pas proposé', () => {
    const schema = createOfferSchema(t);
    expect(issues(schema.safeParse({ prices: [null, null], deliveryDays: 'trois', conditions: '' }))).toEqual(
      ['prices:offers.validation.pricesRequired', 'deliveryDays:offers.validation.days'],
    );
    expect(
      toOfferPayload(lines, { prices: [33800, null], deliveryDays: '7', conditions: 'Comptant' }),
    ).toEqual({
      prices: [{ lineId: 'l1', unitPrice: 33800 }],
      deliveryDays: 7,
      conditions: 'Comptant',
    });
  });

  it('reprend une réponse déjà saisie', () => {
    expect(
      offerToFormValues(lines, {
        supplier: { id: 's1', name: 'Ets Rabe' },
        status: 'ANSWERED',
        deliveryDays: 3,
        conditions: null,
        prices: [{ lineId: 'l2', unitPrice: 12000 }],
      }),
    ).toEqual({ prices: [null, 12000], deliveryDays: '3', conditions: '' });
  });
});

describe('bon de commande', () => {
  const line: PurchaseOrderLineValues = {
    productId: 'p1',
    description: 'Ciment 50 kg',
    reference: 'CIM50',
    unit: 'Sac',
    quantity: '200',
    unitPrice: 33800,
    discountType: '',
    discount: '',
    vatRate: '20',
  };
  const free: PurchaseOrderLineValues = { ...freeOrderLine(), description: 'Transport', unitPrice: 150000 };

  it('fournisseur, lignes et prix obligatoires ; livraison après la commande', () => {
    const schema = createPurchaseOrderSchema(t, 0);
    expect(
      issues(schema.safeParse({ ...emptyPurchaseOrder(TODAY), expectedDate: '2026-10-01' })).sort(),
    ).toEqual([
      'expectedDate:orders.validation.expectedBeforeOrder',
      'lines:orders.validation.linesRequired',
      'supplierId:orders.validation.supplierRequired',
    ]);
    expect(
      issues(
        schema.safeParse({
          ...emptyPurchaseOrder(TODAY, 's1'),
          lines: [{ ...line, quantity: '-1', unitPrice: null, vatRate: '120' }],
        }),
      ),
    ).toEqual([
      'lines.0.quantity:orders.validation.quantity',
      'lines.0.unitPrice:orders.validation.unitPrice',
      'lines.0.vatRate:orders.validation.vatRate',
    ]);
  });

  it('ligne libre : désignation et prix obligatoires', () => {
    const schema = createPurchaseOrderSchema(t, 0);
    expect(
      issues(schema.safeParse({ ...emptyPurchaseOrder(TODAY, 's1'), lines: [freeOrderLine()] })),
    ).toEqual([
      'lines.0.description:orders.validation.descriptionRequired',
      'lines.0.unitPrice:orders.validation.unitPrice',
    ]);
    expect(issues(schema.safeParse({ ...emptyPurchaseOrder(TODAY, 's1'), lines: [free] }))).toEqual([]);
  });

  it('remises : pourcentage de 0 à 100, montant au plus égal à la ligne ou au sous-total', () => {
    const schema = createPurchaseOrderSchema(t, 0);
    const base = emptyPurchaseOrder(TODAY, 's1');
    expect(
      issues(
        schema.safeParse({
          ...base,
          lines: [
            { ...line, discountType: 'PERCENT', discount: '120' },
            { ...free, discountType: 'AMOUNT', discount: '150 001' },
          ],
        }),
      ),
    ).toEqual([
      'lines.0.discount:orders.validation.percent',
      'lines.1.discount:orders.validation.discountAboveLine',
    ]);
    expect(
      issues(schema.safeParse({ ...base, lines: [free], discountType: 'AMOUNT', discount: '150 001' })),
    ).toEqual(['discount:orders.validation.discountAboveSubtotal']);
  });

  it('aperçu en entiers : 200 × 33 800 = 6 760 000 HT, TVA 20 % ; taux vide = sans aperçu de TVA', () => {
    const preview = (lines: PurchaseOrderLineValues[], discountType: '' | 'PERCENT' = '', discount = '') =>
      previewPurchaseOrder({ lines, discountType, discount }, 0);
    expect(preview([line])).toMatchObject({ subtotal: 6760000, vatAmount: 1352000, total: 8112000 });
    expect(preview([line, { ...line, vatRate: '' }]).total).toBeNull();
    // Remise de ligne 10 % puis remise globale 5 % (mêmes règles que les ventes)
    expect(
      preview(
        [
          { ...line, discountType: 'PERCENT', discount: '10' },
          { ...free, vatRate: '0' },
        ],
        'PERCENT',
        '5',
      ),
    ).toMatchObject({ subtotal: 6234000, discountAmount: 311700, vatAmount: 1155960, total: 7078260 });
  });

  it('envoi : taux vide non envoyé, ligne libre sans produit, remises de ligne et globale', () => {
    expect(
      toPurchaseOrderPayload(
        {
          ...emptyPurchaseOrder(TODAY, 's1'),
          discountType: 'AMOUNT',
          discount: '10 000',
          lines: [
            { ...line, discountType: 'PERCENT', discount: '12,5' },
            { ...line, productId: 'p2', quantity: '2,5', vatRate: '' },
            { ...free, unit: 'forfait' },
          ],
        },
        0,
      ),
    ).toEqual({
      supplierId: 's1',
      orderDate: TODAY,
      expectedDate: null,
      notes: null,
      discountType: 'AMOUNT',
      discountValue: 10000,
      lines: [
        {
          productId: 'p1',
          quantity: 200,
          unitPrice: 33800,
          discountType: 'PERCENT',
          discountValue: 12.5,
          vatRate: 20,
        },
        { productId: 'p2', quantity: 2.5, unitPrice: 33800, discountType: null, discountValue: null },
        {
          description: 'Transport',
          unitLabel: 'forfait',
          quantity: 1,
          unitPrice: 150000,
          discountType: null,
          discountValue: null,
        },
      ],
    });
  });

  it('erreurs 422 de l’API reportées sur la ligne et la remise', () => {
    expect(purchaseOrderFieldPath('lines.2.discountValue')).toBe('lines.2.discount');
    expect(purchaseOrderFieldPath('lines.0.productId')).toBe('lines.0.description');
    expect(purchaseOrderFieldPath('lines.1.unitLabel')).toBe('lines.1.unit');
    expect(purchaseOrderFieldPath('discountValue')).toBe('discount');
    expect(purchaseOrderFieldPath('supplierId')).toBe('supplierId');
    expect(purchaseOrderFieldPath('lines.0.unknown')).toBeNull();
  });
});

describe('réception', () => {
  const orderLine = (id: string, quantity: number, remainingQuantity: number): PurchaseOrderLine => ({
    id,
    position: 1,
    product: { id: `p-${id}`, reference: id, name: `Produit ${id}`, unit: 'Sac' },
    description: `Produit ${id}`,
    quantity,
    receivedQuantity: quantity - remainingQuantity,
    remainingQuantity,
    unitPrice: 1000,
    vatRate: 20,
    lineSubtotal: 0,
    lineVat: 0,
    lineTotal: 0,
  });

  it('propose le reste à recevoir de chaque produit, tout reçu par défaut ; jamais une ligne libre', () => {
    const transport: PurchaseOrderLine = { ...orderLine('t', 1, 0), product: null, description: 'Transport' };
    const choices = receiptChoices([
      orderLine('a', 200, 200),
      orderLine('b', 150, 0),
      transport,
      orderLine('c', 40, 10),
    ]);
    expect(choices.map((choice) => [choice.purchaseOrderLineId, choice.expected])).toEqual([
      ['a', 200],
      ['c', 10],
    ]);
    expect(defaultReceipt(choices, TODAY)).toEqual({
      receivedDate: TODAY,
      notes: '',
      quantities: ['200', '10'],
    });
  });

  it('quantités de 0 ou plus, au moins un produit reçu, pas de date future ; chaque ligne part', () => {
    const schema = createReceiptSchema(t, TODAY);
    expect(
      issues(schema.safeParse({ receivedDate: '2026-10-21', notes: '', quantities: ['0', 'x'] })),
    ).toEqual([
      'receivedDate:receipts.validation.dateFuture',
      'quantities.1:receipts.validation.quantity',
      'quantities:receipts.validation.nothingReceived',
    ]);
    const choices = receiptChoices([orderLine('a', 200, 200), orderLine('c', 40, 40)]);
    expect(
      toCreateReceiptPayload('po1', choices, {
        receivedDate: TODAY,
        notes: '2 sacs abîmés',
        quantities: ['120', '0'],
      }),
    ).toEqual({
      purchaseOrderId: 'po1',
      receivedDate: TODAY,
      notes: '2 sacs abîmés',
      lines: [
        { purchaseOrderLineId: 'a', quantityReceived: 120 },
        { purchaseOrderLineId: 'c', quantityReceived: 0 },
      ],
    });
  });
});

describe('unités entières sur les documents d’achat (allowDecimals, 21/10)', () => {
  const tc = ((key: string, options?: { unit?: string }) =>
    `${key}:${options?.unit ?? ''}`) as unknown as TFunction;
  const units = new Map([
    ['Sac', { name: 'Sac', allowDecimals: false }],
    ['Kg', { name: 'Kg', allowDecimals: true }],
  ]);
  const rule = { tc, unitOf: (name: string) => units.get(name) };
  const requestLine = (unit: string, quantity: string) => ({
    productId: `p-${unit}`,
    name: `Produit ${unit}`,
    reference: unit,
    unit,
    quantity,
  });

  it('demande de prix : 2,5 Sac refusé, 2,5 Kg accepté', () => {
    const schema = createPriceRequestSchema(t, TODAY, rule);
    const result = schema.safeParse({
      ...EMPTY_PRICE_REQUEST,
      suppliers: [{ id: 's1', name: 'Ets Rabe' }],
      lines: [requestLine('Sac', '2,5'), requestLine('Kg', '2,5')],
    });
    expect(issues(result)).toEqual(['lines.0.quantity:quantity.integerOnly:Sac']);
  });

  it('bon de commande : quantité entière pour une unité entière (pas pour une ligne libre)', () => {
    const schema = createPurchaseOrderSchema(t, 0, rule);
    const line = (unit: string, quantity: string): PurchaseOrderLineValues => {
      const { name, ...rest } = requestLine(unit, quantity);
      return { ...rest, description: name, unitPrice: 500, discountType: '', discount: '', vatRate: '' };
    };
    const result = schema.safeParse({
      ...emptyPurchaseOrder(TODAY, 's1'),
      lines: [
        line('Sac', '1,5'),
        line('Sac', '3'),
        line('Kg', '0,75'),
        { ...line('Sac', '1,5'), productId: null, description: 'Livraison' },
      ],
    });
    expect(issues(result)).toEqual(['lines.0.quantity:quantity.integerOnly:Sac']);
  });

  it('réception : 4,5 Sac refusé', () => {
    const choices = [
      { purchaseOrderLineId: 'l1', productId: 'p1', name: 'Ciment', unit: 'Sac', ordered: 10, expected: 10 },
      { purchaseOrderLineId: 'l2', productId: 'p2', name: 'Clous', unit: 'Kg', ordered: 5, expected: 5 },
    ];
    const schema = createReceiptSchema(t, TODAY, choices, rule);
    const result = schema.safeParse({ ...defaultReceipt(choices, TODAY), quantities: ['4,5', '2,5'] });
    expect(issues(result)).toEqual(['quantities.0:quantity.integerOnly:Sac']);
  });
});
