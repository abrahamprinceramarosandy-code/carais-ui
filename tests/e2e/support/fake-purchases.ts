import type { Request, Route } from '@playwright/test';
import type { components } from '../../../src/shared/api/schema';
import { error, json, matches, paginate, pdf, statusCounts } from './http';

type S = components['schemas'];

const NOW = '2026-10-19T08:00:00.000Z';
const TODAY = '2026-10-19';
const day = (iso: string | null | undefined) => (iso ? `${iso.slice(0, 10)}T00:00:00.000Z` : null);

interface Deps {
  products: S['ProductDto'][];
  id: (prefix: string) => string;
  userName: string;
}

const ref = (supplier: { id: string; name: string }) => ({ id: supplier.id, name: supplier.name });

/**
 * Achats simulés en mémoire (fournisseurs, demandes de prix, bons de commande, réceptions, prix d'achat), aux formes
 * de schema.d.ts. Les règles reproduisent celles de la spec (statuts, reste à recevoir, entrée en stock).
 */
export class FakePurchases {
  readonly suppliers: S['SupplierDetailDto'][] = [];
  readonly priceRequests: S['PriceRequestDetailDto'][] = [];
  readonly orders: S['PurchaseOrderDetailDto'][] = [];
  readonly receipts: S['GoodsReceiptDetailDto'][] = [];
  readonly prices: S['PurchasePriceDto'][] = [];

  private readonly deps: Deps;

  constructor(deps: Deps) {
    this.deps = deps;
  }

  private product(id: string) {
    const found = this.deps.products.find((item) => item.id === id);
    if (!found) throw new Error(`produit inconnu : ${id}`);
    return found;
  }

  private productRef(id: string): S['PurchaseProductRefDto'] {
    const item = this.product(id);
    return { id: item.id, reference: item.reference, name: item.name, unit: item.unit.name };
  }

  // ActivityDto.details est typé « Record<string, never> » dans la spec : forme réelle libre ({ supplier }…)
  private activity(action: string, details: Record<string, unknown> | null = null) {
    return {
      id: this.deps.id('act'),
      action,
      details: details as Record<string, never> | null,
      user: this.deps.userName,
      createdAt: NOW,
    };
  }

  addSupplier(fields: Pick<S['SupplierDetailDto'], 'name'> & Partial<S['SupplierDetailDto']>) {
    const supplier: S['SupplierDetailDto'] = {
      id: this.deps.id('sup'),
      phone: null,
      country: 'MG',
      email: null,
      city: null,
      isActive: true,
      productCount: 0,
      address: null,
      nif: null,
      stat: null,
      paymentTerm: null,
      notes: null,
      contacts: [],
      products: [],
      createdAt: NOW,
      updatedAt: NOW,
      ...fields,
    };
    supplier.productCount = supplier.products.length;
    this.suppliers.push(supplier);
    return supplier;
  }

  /** Prix déjà payés pour un produit (historique du comparatif). */
  addPrice(productId: string, supplier: { id: string; name: string }, unitPrice: number, priceDate: string) {
    this.prices.push({
      id: this.deps.id('pp'),
      product: this.productRef(productId),
      supplier: ref(supplier),
      unitPrice,
      priceDate: day(priceDate) ?? NOW,
    });
  }

  private number(prefix: string, count: number) {
    return `${prefix}${String(count + 1).padStart(4, '0')}`;
  }

  private buildOrder(
    supplier: { id: string; name: string },
    lines: S['PurchaseOrderLineInputDto'][],
    extra: Partial<S['PurchaseOrderDetailDto']> = {},
  ): S['PurchaseOrderDetailDto'] {
    const built = lines.map((line, index) => {
      // Ligne libre (transport, frais) : pas de produit, jamais reçue en stock
      const item = line.productId ? this.product(line.productId) : null;
      const unitPrice = line.unitPrice ?? item?.purchasePrice ?? 0;
      const vatRate = line.vatRate ?? 20;
      const gross = Math.round(line.quantity * unitPrice);
      const discount =
        line.discountType === 'PERCENT'
          ? Math.round((gross * (line.discountValue ?? 0)) / 100)
          : Math.min(line.discountValue ?? 0, gross);
      const lineSubtotal = gross - discount;
      const lineVat = Math.round((lineSubtotal * vatRate) / 100);
      return {
        id: this.deps.id('pol'),
        position: index + 1,
        product: item ? this.productRef(item.id) : null,
        description: line.description ?? item?.name ?? '',
        quantity: line.quantity,
        unitLabel: line.unitLabel ?? item?.unit.name ?? null,
        receivedQuantity: 0,
        remainingQuantity: item ? line.quantity : 0,
        unitPrice,
        discountType: line.discountType ?? null,
        discountValue: line.discountValue ?? null,
        vatRate,
        lineSubtotal,
        lineVat,
        lineTotal: lineSubtotal + lineVat,
      };
    });
    const subtotal = built.reduce((sum, line) => sum + line.lineSubtotal, 0);
    const vatAmount = built.reduce((sum, line) => sum + line.lineVat, 0);
    return {
      id: this.deps.id('po'),
      number: this.number('BC-', this.orders.length),
      status: 'DRAFT',
      supplier: ref(supplier),
      orderDate: day(TODAY) ?? NOW,
      expectedDate: null,
      total: subtotal + vatAmount,
      priceRequest: null,
      discountType: null,
      discountValue: null,
      subtotal,
      discountAmount: 0,
      vatAmount,
      notes: null,
      cancelReason: null,
      createdBy: this.deps.userName,
      lines: built,
      goodsReceipts: [],
      activity: [this.activity('created')],
      createdAt: NOW,
      updatedAt: NOW,
      ...extra,
    };
  }

  /** Bon de commande déjà envoyé, prêt à réceptionner. */
  seedSentOrder(
    supplier: { id: string; name: string },
    lines: { productId: string; quantity: number; unitPrice: number }[],
  ) {
    const order = this.buildOrder(supplier, lines, { status: 'SENT' });
    this.orders.unshift(order);
    return order;
  }

  /** Jeu complet pour les audits : trois fournisseurs, une demande envoyée avec trois offres, un bon envoyé. */
  seedDemo() {
    const supplier = this.addSupplier({
      name: 'Ets Rabe Distribution',
      phone: '+261341111111',
      city: 'Toamasina',
    });
    const others = [
      this.addSupplier({ name: 'Matériaux Tana Sud', phone: '+261342222222' }),
      this.addSupplier({ name: 'Dépôt Ankorondrano' }),
    ];
    this.addPrice('p-cim', supplier, 34200, '2026-04-02');
    this.addPrice('p-cim', supplier, 34900, '2026-08-20');
    const lineId = this.deps.id('prl');
    const offers: [S['PurchaseRefDto'], number, number][] = [
      [ref(supplier), 33800, 7],
      [ref(others[0] ?? supplier), 34500, 3],
      [ref(others[1] ?? supplier), 35200, 2],
    ];
    const priceRequest: S['PriceRequestDetailDto'] = {
      id: this.deps.id('pr'),
      number: this.number('DP-', this.priceRequests.length),
      status: 'SENT',
      responseDeadline: null,
      lineCount: 1,
      supplierCount: 3,
      answeredCount: 3,
      createdAt: NOW,
      notes: null,
      cancelledAt: null,
      cancelReason: null,
      createdBy: this.deps.userName,
      lines: [{ id: lineId, product: this.productRef('p-cim'), quantity: 200 }],
      suppliers: offers.map(([entry, unitPrice, deliveryDays]) => ({
        supplier: entry,
        phone: null,
        email: null,
        status: 'ANSWERED',
        sentAt: NOW,
        respondedAt: NOW,
        deliveryDays,
        conditions: null,
        prices: [{ lineId, unitPrice }],
      })),
      purchaseOrders: [],
      activity: [this.activity('created')],
      updatedAt: NOW,
    };
    this.priceRequests.unshift(priceRequest);
    const purchaseOrder = this.seedSentOrder(supplier, [
      { productId: 'p-cim', quantity: 200, unitPrice: 33800 },
    ]);
    return { supplier, priceRequest, purchaseOrder };
  }

  handle(route: Route, request: Request, method: string, path: string, url: URL) {
    return (
      this.supplierRoutes(route, request, method, path, url) ??
      this.priceRequestRoutes(route, request, method, path, url) ??
      this.orderRoutes(route, request, method, path, url) ??
      this.receiptRoutes(route, request, method, path, url) ??
      this.priceRoutes(route, method, path, url)
    );
  }

  private supplierRoutes(route: Route, request: Request, method: string, path: string, url: URL) {
    if (path === '/suppliers' && method === 'GET') {
      const q = url.searchParams.get('q');
      const isActive = url.searchParams.get('isActive');
      const productId = url.searchParams.get('productId');
      const items: S['SupplierListItemDto'][] = this.suppliers
        .filter(
          (supplier) =>
            matches(`${supplier.name} ${supplier.phone ?? ''}`, q) &&
            (isActive === null || String(supplier.isActive) === isActive) &&
            (!productId || supplier.products.some((item) => item.product.id === productId)),
        )
        .map(({ id, name, phone, country, email, city, isActive: active, productCount }) => ({
          id,
          name,
          phone,
          country,
          email,
          city,
          isActive: active,
          productCount,
        }));
      return json(route, 200, paginate(items, url));
    }
    if (path === '/suppliers' && method === 'POST') {
      const input = request.postDataJSON() as S['CreateSupplierDto'];
      const same = this.suppliers.filter(
        (supplier) => supplier.name.toLowerCase() === input.name.toLowerCase(),
      );
      if (same.length > 0 && !input.confirmDuplicate) {
        return json(route, 409, {
          statusCode: 409,
          message: 'Un fournisseur semblable existe déjà.',
          duplicates: same.map(({ id, name, phone, nif }) => ({ id, name, phone, nif })),
        });
      }
      const created = this.addSupplier({
        name: input.name,
        phone: input.phone ? `+261${input.phone.replace(/\D/g, '').replace(/^0/, '')}` : null,
        email: input.email ?? null,
        city: input.city ?? null,
        address: input.address ?? null,
        nif: input.nif ?? null,
        stat: input.stat ?? null,
        notes: input.notes ?? null,
      });
      return json(route, 201, created);
    }
    const match = /^\/suppliers\/([^/]+)(?:\/(contacts|products)(?:\/([^/]+))?)?$/.exec(path);
    if (!match) return undefined;
    const supplier = this.suppliers.find((item) => item.id === match[1]);
    if (!supplier) return error(route, 404, 'Fournisseur introuvable.');
    const [, , section, childId] = match;
    if (!section && method === 'GET') return json(route, 200, supplier);
    if (!section && method === 'PATCH') {
      const input = request.postDataJSON() as S['UpdateSupplierDto'];
      Object.assign(supplier, input, { updatedAt: NOW });
      return json(route, 200, supplier);
    }
    if (section === 'products' && childId && method === 'PUT') {
      const input = request.postDataJSON() as S['SetSupplierProductDto'];
      const existing = supplier.products.find((item) => item.product.id === childId);
      const item = this.product(childId);
      if (existing) existing.supplierReference = input.supplierReference ?? null;
      else
        supplier.products.push({
          product: { id: item.id, reference: item.reference, name: item.name, isActive: item.isActive },
          supplierReference: input.supplierReference ?? null,
        });
      supplier.productCount = supplier.products.length;
      return json(
        route,
        200,
        supplier.products.find((entry) => entry.product.id === childId),
      );
    }
    if (section === 'products' && childId && method === 'DELETE') {
      supplier.products = supplier.products.filter((item) => item.product.id !== childId);
      supplier.productCount = supplier.products.length;
      return json(route, 204);
    }
    if (section === 'contacts' && !childId && method === 'POST') {
      const input = request.postDataJSON() as S['SupplierContactInputDto'];
      const contact = {
        id: this.deps.id('sc'),
        name: input.name,
        position: input.position ?? null,
        phone: input.phone ?? null,
        email: input.email ?? null,
      };
      supplier.contacts.push(contact);
      return json(route, 201, contact);
    }
    if (section === 'contacts' && childId && method === 'DELETE') {
      supplier.contacts = supplier.contacts.filter((contact) => contact.id !== childId);
      return json(route, 204);
    }
    return undefined;
  }

  private priceRequestRoutes(route: Route, request: Request, method: string, path: string, url: URL) {
    if (path === '/price-requests' && method === 'GET') {
      const status = url.searchParams.get('status');
      const supplierId = url.searchParams.get('supplierId');
      const items: S['PriceRequestListItemDto'][] = this.priceRequests
        .filter(
          (item) =>
            (!status || item.status === status) &&
            (!supplierId || item.suppliers.some((entry) => entry.supplier.id === supplierId)),
        )
        .map(
          ({
            id,
            number,
            status: state,
            responseDeadline,
            lineCount,
            supplierCount,
            answeredCount,
            createdAt,
          }) => ({
            id,
            number,
            status: state,
            responseDeadline,
            lineCount,
            supplierCount,
            answeredCount,
            createdAt,
          }),
        );
      return json(route, 200, paginate(items, url));
    }
    if (path === '/price-requests' && method === 'POST') {
      const input = request.postDataJSON() as S['CreatePriceRequestDto'];
      const created: S['PriceRequestDetailDto'] = {
        id: this.deps.id('pr'),
        number: this.number('DP-', this.priceRequests.length),
        status: 'DRAFT',
        responseDeadline: day(input.responseDeadline),
        lineCount: input.lines.length,
        supplierCount: input.supplierIds.length,
        answeredCount: 0,
        createdAt: NOW,
        notes: input.notes ?? null,
        cancelledAt: null,
        cancelReason: null,
        createdBy: this.deps.userName,
        lines: input.lines.map((line) => ({
          id: this.deps.id('prl'),
          product: this.productRef(line.productId),
          quantity: line.quantity,
        })),
        suppliers: input.supplierIds.map((supplierId) => {
          const supplier = this.suppliers.find((item) => item.id === supplierId);
          if (!supplier) throw new Error('fournisseur inconnu');
          return {
            supplier: ref(supplier),
            phone: supplier.phone ?? null,
            email: supplier.email ?? null,
            status: 'PENDING' as const,
            prices: [],
          };
        }),
        purchaseOrders: [],
        activity: [this.activity('created')],
        updatedAt: NOW,
      };
      this.priceRequests.unshift(created);
      return json(route, 201, created);
    }
    const match =
      /^\/price-requests\/([^/]+)(?:\/(send|close|cancel|comparison|purchase-orders|pdf|suppliers\/([^/]+)\/(offer|decline)))?$/.exec(
        path,
      );
    if (!match) return undefined;
    const pr = this.priceRequests.find((item) => item.id === match[1]);
    if (!pr) return error(route, 404, 'Demande de prix introuvable.');
    const action = match[2];
    const supplierId = match[3];
    const supplierAction = match[4];
    if (!action && method === 'GET') return json(route, 200, pr);
    if (action === 'pdf' && method === 'GET') return pdf(route);
    if (action === 'send' && method === 'POST') {
      pr.status = 'SENT';
      for (const entry of pr.suppliers) entry.sentAt = NOW;
      pr.activity.push(this.activity('sent'));
      return json(route, 200, pr);
    }
    if ((action === 'close' || action === 'cancel') && method === 'POST') {
      pr.status = action === 'close' ? 'CLOSED' : 'CANCELLED';
      if (action === 'cancel')
        pr.cancelReason = (request.postDataJSON() as S['CancelPriceRequestDto']).reason;
      pr.activity.push(this.activity(action === 'close' ? 'closed' : 'cancelled'));
      return json(route, 200, pr);
    }
    if (supplierAction && supplierId) {
      const entry = pr.suppliers.find((item) => item.supplier.id === supplierId);
      if (!entry) return error(route, 404, 'Fournisseur introuvable.');
      if (supplierAction === 'offer' && method === 'PUT') {
        const input = request.postDataJSON() as S['RecordOfferDto'];
        Object.assign(entry, {
          status: 'ANSWERED',
          respondedAt: NOW,
          prices: input.prices,
          deliveryDays: input.deliveryDays ?? null,
          conditions: input.conditions ?? null,
        });
        pr.activity.push(this.activity('offer_recorded', { supplier: entry.supplier.name }));
      } else if (supplierAction === 'decline' && method === 'POST') {
        const input = request.postDataJSON() as S['DeclineOfferDto'];
        Object.assign(entry, {
          status: 'DECLINED',
          respondedAt: NOW,
          declineReason: input.reason ?? null,
          prices: [],
        });
      }
      pr.answeredCount = pr.suppliers.filter((item) => item.status !== 'PENDING').length;
      return json(route, 200, pr);
    }
    if (action === 'comparison' && method === 'GET') return json(route, 200, this.comparison(pr));
    if (action === 'purchase-orders' && method === 'POST') {
      const input = request.postDataJSON() as S['OrderFromPriceRequestDto'];
      const comparison = this.comparison(pr);
      const allocations =
        input.mode === 'supplier'
          ? [
              {
                supplierId: input.supplierId ?? '',
                lineIds: comparison.lines
                  .filter((line) => line.offers.some((offer) => offer.supplierId === input.supplierId))
                  .map((line) => line.lineId),
              },
            ]
          : comparison.bestPerLine.allocations;
      const created = allocations.map((allocation) => {
        const entry = pr.suppliers.find((item) => item.supplier.id === allocation.supplierId);
        if (!entry) throw new Error('fournisseur absent de la demande');
        const lines = allocation.lineIds.map((lineId) => {
          const line = pr.lines.find((item) => item.id === lineId);
          const price = entry.prices.find((item) => item.lineId === lineId);
          if (!line || !price) throw new Error('ligne sans offre');
          return { productId: line.product.id, quantity: line.quantity, unitPrice: price.unitPrice };
        });
        const order = this.buildOrder(entry.supplier, lines, {
          priceRequest: { id: pr.id, number: pr.number },
        });
        this.orders.unshift(order);
        pr.purchaseOrders.push({
          id: order.id,
          number: order.number,
          status: order.status,
          supplier: order.supplier,
          total: order.total,
        });
        return order;
      });
      const ordered = new Set(allocations.flatMap((allocation) => allocation.lineIds));
      const result: S['OrderFromPriceRequestResultDto'] = {
        purchaseOrders: created,
        skippedLineIds: pr.lines.filter((line) => !ordered.has(line.id)).map((line) => line.id),
      };
      return json(route, 201, result);
    }
    if (!action && method === 'PATCH') {
      const input = request.postDataJSON() as S['UpdatePriceRequestDto'];
      if (input.notes !== undefined) pr.notes = input.notes;
      if (input.responseDeadline !== undefined) pr.responseDeadline = day(input.responseDeadline);
      return json(route, 200, pr);
    }
    return undefined;
  }

  private comparison(pr: S['PriceRequestDetailDto']): S['PriceRequestComparisonDto'] {
    const answered = pr.suppliers.filter((entry) => entry.status === 'ANSWERED');
    const lines: S['ComparisonLineDto'][] = pr.lines.map((line) => {
      const offers = answered.flatMap((entry) => {
        const price = entry.prices.find((item) => item.lineId === line.id);
        return price
          ? [
              {
                supplierId: entry.supplier.id,
                unitPrice: price.unitPrice,
                lineTotal: Math.round(line.quantity * price.unitPrice),
                isBest: false,
              },
            ]
          : [];
      });
      const best = [...offers].sort((a, b) => a.unitPrice - b.unitPrice)[0];
      if (best) best.isBest = true;
      return {
        lineId: line.id,
        product: line.product,
        quantity: line.quantity,
        offers,
        bestSupplierId: best?.supplierId ?? null,
      };
    });
    const suppliers: S['ComparisonSupplierDto'][] = pr.suppliers.map((entry) => {
      const quoted = lines.filter((line) =>
        line.offers.some((offer) => offer.supplierId === entry.supplier.id),
      );
      return {
        supplierId: entry.supplier.id,
        name: entry.supplier.name,
        status: entry.status,
        deliveryDays: entry.deliveryDays ?? null,
        conditions: entry.conditions ?? null,
        quotedLines: quoted.length,
        complete: quoted.length === lines.length,
        total: quoted.reduce(
          (sum, line) =>
            sum + (line.offers.find((offer) => offer.supplierId === entry.supplier.id)?.lineTotal ?? 0),
          0,
        ),
      };
    });
    const complete = suppliers.filter((supplier) => supplier.status === 'ANSWERED' && supplier.complete);
    const pick = (supplier: S['ComparisonSupplierDto'] | undefined) =>
      supplier
        ? {
            supplierId: supplier.supplierId,
            name: supplier.name,
            total: supplier.total,
            deliveryDays: supplier.deliveryDays ?? null,
          }
        : null;
    const bySupplier = new Map<string, { name: string; lineIds: string[]; total: number }>();
    for (const line of lines) {
      const best = line.offers.find((offer) => offer.isBest);
      if (!best) continue;
      const name = suppliers.find((supplier) => supplier.supplierId === best.supplierId)?.name ?? '';
      const current = bySupplier.get(best.supplierId) ?? { name, lineIds: [], total: 0 };
      current.lineIds.push(line.lineId);
      current.total += best.lineTotal;
      bySupplier.set(best.supplierId, current);
    }
    const allocations = [...bySupplier].map(([supplierId, value]) => ({ supplierId, ...value }));
    return {
      lines,
      suppliers,
      cheapest: pick([...complete].sort((a, b) => a.total - b.total)[0]),
      fastest: pick(
        [...complete]
          .filter((item) => item.deliveryDays != null)
          .sort((a, b) => (a.deliveryDays ?? 0) - (b.deliveryDays ?? 0))[0],
      ),
      bestPerLine: {
        total: allocations.reduce((sum, item) => sum + item.total, 0),
        missingLineIds: lines.filter((line) => line.offers.length === 0).map((line) => line.lineId),
        allocations,
      },
    };
  }

  private orderRoutes(route: Route, request: Request, method: string, path: string, url: URL) {
    if (path === '/purchase-orders' && method === 'GET') {
      const status = url.searchParams.get('status');
      const supplierId = url.searchParams.get('supplierId');
      const items: S['PurchaseOrderListItemDto'][] = this.orders
        .filter(
          (order) =>
            (!status || order.status === status) && (!supplierId || order.supplier.id === supplierId),
        )
        .map(({ id, number, status: state, supplier, orderDate, expectedDate, total, priceRequest }) => ({
          id,
          number,
          status: state,
          supplier,
          orderDate,
          expectedDate,
          total,
          priceRequest,
        }));
      return json(route, 200, {
        ...paginate(items, url),
        counts: statusCounts(this.orders, ['DRAFT', 'SENT', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CANCELLED']),
      });
    }
    if (path === '/purchase-orders' && method === 'POST') {
      const input = request.postDataJSON() as S['CreatePurchaseOrderDto'];
      const supplier = this.suppliers.find((item) => item.id === input.supplierId);
      if (!supplier)
        return error(route, 422, 'Fournisseur introuvable.', { supplierId: ['Fournisseur introuvable.'] });
      const order = this.buildOrder(supplier, input.lines, {
        orderDate: day(input.orderDate) ?? NOW,
        expectedDate: day(input.expectedDate),
        notes: input.notes ?? null,
      });
      this.orders.unshift(order);
      return json(route, 201, order);
    }
    const match = /^\/purchase-orders\/([^/]+)(?:\/(send|cancel|pdf))?$/.exec(path);
    if (!match) return undefined;
    const order = this.orders.find((item) => item.id === match[1]);
    if (!order) return error(route, 404, 'Bon de commande introuvable.');
    const action = match[2];
    if (!action && method === 'GET') return json(route, 200, order);
    if (action === 'pdf') return pdf(route);
    if (action === 'send' && method === 'POST') {
      order.status = 'SENT';
      order.activity.push(this.activity('sent'));
      return json(route, 200, order);
    }
    if (action === 'cancel' && method === 'POST') {
      order.status = 'CANCELLED';
      order.cancelReason = (request.postDataJSON() as S['CancelPurchaseOrderDto']).reason;
      return json(route, 200, order);
    }
    return undefined;
  }

  private receiptRoutes(route: Route, request: Request, method: string, path: string, url: URL) {
    if (path === '/goods-receipts' && method === 'GET') {
      const status = url.searchParams.get('status');
      const supplierId = url.searchParams.get('supplierId');
      const items: S['GoodsReceiptListItemDto'][] = this.receipts
        .filter(
          (receipt) =>
            (!status || receipt.status === status) && (!supplierId || receipt.supplier.id === supplierId),
        )
        .map(
          ({
            id,
            number,
            status: state,
            purchaseOrder,
            supplier,
            receivedDate,
            receivedLineCount,
            validatedAt,
          }) => ({
            id,
            number,
            status: state,
            purchaseOrder,
            supplier,
            receivedDate,
            receivedLineCount,
            validatedAt,
          }),
        );
      return json(route, 200, paginate(items, url));
    }
    if (path === '/goods-receipts' && method === 'POST') {
      const input = request.postDataJSON() as S['CreateGoodsReceiptDto'];
      const order = this.orders.find((item) => item.id === input.purchaseOrderId);
      if (!order) return error(route, 422, 'Bon de commande introuvable.');
      const lines: S['GoodsReceiptLineInputDto'][] =
        input.lines ??
        order.lines
          .filter((line) => line.product)
          .map((line) => ({ purchaseOrderLineId: line.id, quantityReceived: line.remainingQuantity }));
      const receipt: S['GoodsReceiptDetailDto'] = {
        id: this.deps.id('gr'),
        number: this.number('R-', this.receipts.length),
        status: 'DRAFT',
        purchaseOrder: { id: order.id, number: order.number },
        supplier: order.supplier,
        receivedDate: day(input.receivedDate) ?? NOW,
        receivedLineCount: lines.filter((line) => line.quantityReceived > 0).length,
        validatedAt: null,
        notes: input.notes ?? null,
        createdBy: this.deps.userName,
        validatedBy: null,
        lines: lines.map((line) => {
          const orderLine = order.lines.find((item) => item.id === line.purchaseOrderLineId);
          if (!orderLine?.product) throw new Error('ligne de commande inconnue ou ligne libre');
          return {
            id: this.deps.id('grl'),
            purchaseOrderLineId: orderLine.id,
            product: orderLine.product,
            quantityOrdered: orderLine.quantity,
            quantityExpected: orderLine.remainingQuantity,
            quantityReceived: line.quantityReceived,
            unitPrice: orderLine.unitPrice,
            discrepancyNote: line.discrepancyNote ?? null,
          };
        }),
        activity: [this.activity('created')],
        createdAt: NOW,
        updatedAt: NOW,
      };
      this.receipts.unshift(receipt);
      order.goodsReceipts.push({
        id: receipt.id,
        number: receipt.number,
        status: 'DRAFT',
        receivedDate: receipt.receivedDate,
      });
      return json(route, 201, receipt);
    }
    const match = /^\/goods-receipts\/([^/]+)(?:\/(validate))?$/.exec(path);
    if (!match) return undefined;
    const receipt = this.receipts.find((item) => item.id === match[1]);
    if (!receipt) return error(route, 404, 'Réception introuvable.');
    const order = this.orders.find((item) => item.id === receipt.purchaseOrder.id);
    if (!match[2] && method === 'GET') return json(route, 200, receipt);
    if (match[2] === 'validate' && method === 'POST' && order) {
      for (const line of receipt.lines) {
        const orderLine = order.lines.find((item) => item.id === line.purchaseOrderLineId);
        const item = this.product(line.product.id);
        if (!orderLine || line.quantityReceived <= 0) continue;
        orderLine.receivedQuantity += line.quantityReceived;
        orderLine.remainingQuantity = Math.max(0, orderLine.quantity - orderLine.receivedQuantity);
        item.stockQuantity += line.quantityReceived;
        item.purchasePrice = line.unitPrice;
        this.prices.unshift({
          id: this.deps.id('pp'),
          product: line.product,
          supplier: receipt.supplier,
          unitPrice: line.unitPrice,
          priceDate: receipt.receivedDate,
          purchaseOrder: { id: order.id, number: order.number },
          goodsReceipt: { id: receipt.id, number: receipt.number },
        });
      }
      order.status = order.lines.every((line) => line.remainingQuantity === 0)
        ? 'RECEIVED'
        : 'PARTIALLY_RECEIVED';
      receipt.status = 'VALIDATED';
      receipt.validatedAt = NOW;
      receipt.validatedBy = this.deps.userName;
      const linked = order.goodsReceipts.find((item) => item.id === receipt.id);
      if (linked) linked.status = 'VALIDATED';
      return json(route, 200, receipt);
    }
    if (!match[2] && method === 'DELETE' && order) {
      this.receipts.splice(this.receipts.indexOf(receipt), 1);
      order.goodsReceipts = order.goodsReceipts.filter((item) => item.id !== receipt.id);
      return json(route, 204);
    }
    return undefined;
  }

  private priceRoutes(route: Route, method: string, path: string, url: URL) {
    if (method !== 'GET') return undefined;
    if (path === '/purchase-prices') {
      const productId = url.searchParams.get('productId');
      return json(
        route,
        200,
        paginate(
          this.prices.filter((price) => !productId || price.product.id === productId),
          url,
        ),
      );
    }
    const match = /^\/purchase-prices\/products\/([^/]+)$/.exec(path);
    if (!match) return undefined;
    const item = this.product(match[1] ?? '');
    const prices = this.prices.filter((price) => price.product.id === item.id);
    const bySupplier = new Map<string, S['PurchasePriceDto'][]>();
    for (const price of prices)
      bySupplier.set(price.supplier.id, [...(bySupplier.get(price.supplier.id) ?? []), price]);
    const result: S['ProductPurchasePricesDto'] = {
      product: this.productRef(item.id),
      purchasePrice: item.purchasePrice ?? 0,
      suppliers: [...bySupplier.values()].map((list) => {
        const values = list.map((price) => price.unitPrice);
        const [latest] = [...list].sort((a, b) => b.priceDate.localeCompare(a.priceDate));
        return {
          supplier: list[0]?.supplier ?? { id: '', name: '' },
          lastPrice: latest?.unitPrice ?? 0,
          lastDate: latest?.priceDate ?? NOW,
          minPrice: Math.min(...values),
          maxPrice: Math.max(...values),
          purchaseCount: list.length,
        };
      }),
    };
    return json(route, 200, result);
  }
}
