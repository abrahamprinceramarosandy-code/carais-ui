import type { Page, Request, Route } from '@playwright/test';
import type { components } from '../../../src/shared/api/schema';
import { FakePurchases } from './fake-purchases';
import { cors, error, json, matches, paginate, statusCounts } from './http';

type S = components['schemas'];

const NOW = '2026-10-19T08:00:00.000Z';
const TODAY = '2026-10-19';

/** Identifiants fictifs de la fausse API (aucun compte réel). */
export const FAKE_LOGIN = { identifier: '034 00 000 00', password: 'Motdepasse-E2E-1', otp: '123456' };

const company: S['CompanyDto'] = {
  id: 'co-1',
  name: 'Quincaillerie Démo',
  vatSubject: false,
  vatRate: 20,
  country: 'MG',
  currency: 'MGA',
  currencyDecimals: 0,
  timezone: 'Indian/Antananarivo',
  dormantDays: 90,
  acceptedPaymentMethods: ['CASH', 'MVOLA', 'ORANGE_MONEY', 'BANK_TRANSFER'],
  plan: 'BUSINESS',
  modules: ['COLLECTION', 'PURCHASES'],
  allowedRoles: ['ADMIN', 'SALES', 'MANAGER', 'WAREHOUSE'],
};

const admin: S['AuthUserDto'] = {
  id: 'u-admin',
  fullName: 'Hanta Démo',
  email: null,
  phone: '+261340000000',
  role: 'ADMIN',
  sessionTimeoutMinutes: null,
  company: {
    id: company.id,
    name: company.name,
    logoUrl: null,
    vatSubject: company.vatSubject,
    country: company.country,
    currency: company.currency,
    currencyDecimals: company.currencyDecimals,
    plan: company.plan,
    modules: company.modules,
    allowedRoles: company.allowedRoles,
  },
};

const salesRep: S['UserRefDto'] = { id: 'u-rep', fullName: 'Hery Commercial' };

/** Facture à encaisser : émise ou payée en partie. */
const isUnpaid = (invoice: { status: S['InvoiceStatus'] }) =>
  invoice.status === 'ISSUED' || invoice.status === 'PARTIALLY_PAID';
const paymentTerm: S['PaymentTermDto'] = {
  id: 'pt-30',
  label: '30 jours',
  days: 30,
  endOfMonth: false,
  isDefault: true,
  isActive: true,
};
const category: S['ReferenceItemDto'] = { id: 'cat-mat', name: 'Matériaux', productCount: 2 };
const unitSac = { id: 'u-sac', name: 'Sac' };
const unitPiece = { id: 'u-piece', name: 'Pièce' };

function product(
  fields: Pick<S['ProductDto'], 'id' | 'reference' | 'name' | 'salePrice' | 'stockQuantity'> & {
    unit: { id: string; name: string; allowDecimals?: boolean };
  },
): S['ProductDto'] {
  return {
    ...fields,
    unit: { allowDecimals: true, ...fields.unit },
    barcode: null,
    description: null,
    category: { id: category.id, name: category.name },
    purchasePrice: Math.round((fields.salePrice ?? 0) * 0.8),
    vatRate: null,
    alertThreshold: 5,
    stockStatus: 'IN_STOCK',
    stockValue: fields.stockQuantity * Math.round((fields.salePrice ?? 0) * 0.8),
    photoUrl: null,
    lastSaleDate: null,
    isDormant: false,
    isActive: true,
    createdAt: NOW,
    updatedAt: NOW,
  };
}

function customerDetail(
  fields: Pick<S['CustomerDetailDto'], 'id' | 'name' | 'phone' | 'type'> & Partial<S['CustomerDetailDto']>,
): S['CustomerDetailDto'] {
  return {
    email: null,
    city: null,
    salesRep,
    isActive: true,
    balance: 0,
    overdueAmount: 0,
    address: null,
    nif: null,
    stat: null,
    paymentTerm: { id: paymentTerm.id, label: paymentTerm.label, days: paymentTerm.days, endOfMonth: false },
    creditLimit: null,
    creditStatus: 'NONE',
    notes: null,
    contacts: [],
    createdAt: NOW,
    updatedAt: NOW,
    ...fields,
  };
}

interface Options {
  /** Session ouverte dès le départ (les parcours autres que la connexion). */
  signedIn?: boolean;
  role?: S['UserRole'];
}

/**
 * API Carais simulée en mémoire, aux formes de schema.d.ts. Une route non prévue répond 501 et est notée dans
 * `unhandled` : chaque test vérifie qu'il n'y en a aucune.
 */
export class FakeApi {
  signedIn: boolean;
  readonly user: S['AuthUserDto'];
  readonly unhandled: string[] = [];
  readonly calls: { method: string; path: string; body: unknown }[] = [];

  readonly customers: S['CustomerDetailDto'][] = [
    customerDetail({
      id: 'c-soa',
      type: 'COMPANY',
      name: 'Épicerie Soa',
      phone: '+261341234567',
      city: 'Antananarivo',
    }),
  ];
  readonly products: S['ProductDto'][] = [
    product({
      id: 'p-cim',
      reference: 'CIM50',
      name: 'Ciment 50 kg',
      salePrice: 36000,
      stockQuantity: 40,
      unit: unitSac,
    }),
    product({
      id: 'p-eau',
      reference: 'EAU15',
      name: 'Eau minérale 1,5 L',
      salePrice: 1800,
      stockQuantity: 130,
      unit: unitPiece,
    }),
  ];
  readonly quotes: S['QuoteDetailDto'][] = [];
  readonly orders: S['SalesOrderDetailDto'][] = [];
  readonly deliveryNotes: S['DeliveryNoteDetailDto'][] = [];
  readonly invoices: S['InvoiceDetailDto'][] = [];
  readonly inventories: S['InventoryDetailDto'][] = [];
  readonly collectionActions: S['CollectionActionDto'][] = [];
  /** Achats (fournisseurs, demandes de prix, bons de commande, réceptions) : même stock que les ventes. */
  readonly purchases = new FakePurchases({
    products: this.products,
    id: (prefix) => this.id(prefix),
    userName: admin.fullName,
  });
  readonly promises: S['PaymentPromiseDto'][] = [];
  readonly reminderTemplates: S['ReminderTemplateDto'][] = [
    {
      id: 'tpl-1',
      name: 'Rappel aimable',
      body: 'Bonjour {client}, la facture {numéro} de {montant}, échue le {date}, reste à régler. {entreprise}',
      minDaysOverdue: 1,
      position: 1,
      isActive: true,
      usageCount: 0,
    },
    {
      id: 'tpl-2',
      name: 'Deuxième rappel',
      body: 'Bonjour {client}, sauf erreur de notre part, la facture {numéro} ({montant}) est toujours impayée. {entreprise}',
      minDaysOverdue: 30,
      position: 2,
      isActive: true,
      usageCount: 0,
    },
  ];
  private seq = 0;

  readonly team: S['UserDto'][] = [
    {
      id: admin.id,
      fullName: admin.fullName,
      email: null,
      phone: admin.phone,
      role: 'ADMIN',
      isActive: true,
      invitationPending: false,
      lastLoginAt: NOW,
      createdAt: NOW,
    },
    {
      id: salesRep.id,
      fullName: salesRep.fullName,
      email: null,
      phone: '+261320000000',
      role: 'SALES',
      isActive: true,
      invitationPending: true,
      lastLoginAt: null,
      createdAt: NOW,
    },
  ];
  readonly sequences: S['DocumentSequenceDto'][] = (
    [
      ['QUOTE', 'D-'],
      ['SALES_ORDER', 'C-'],
      ['DELIVERY_NOTE', 'BL-'],
      ['INVOICE', 'F-'],
      ['PRICE_REQUEST', 'DP-'],
      ['PURCHASE_ORDER', 'BC-'],
      ['GOODS_RECEIPT', 'R-'],
      ['INVENTORY', 'INV-'],
    ] as const
  ).map(([type, prefix]) => ({
    type,
    prefix,
    yearly: true,
    nextNumber: 1,
    padding: 4,
    preview: `${prefix}2026-0001`,
  }));

  constructor({ signedIn = false, role = 'ADMIN' }: Options = {}) {
    this.signedIn = signedIn;
    this.user = { ...admin, role };
  }

  /** Comme l'API : prix d'achat masqués au commercial, prix de vente au magasinier (null, jamais 0). */
  private priced(item: S['ProductDto']): S['ProductDto'] {
    const { role } = this.user;
    return {
      ...item,
      purchasePrice: role === 'SALES' ? null : item.purchasePrice,
      stockValue: role === 'SALES' ? null : item.stockValue,
      salePrice: role === 'WAREHOUSE' ? null : item.salePrice,
    };
  }

  /** Un devis transformé en commande et un inventaire en cours, pour ouvrir leurs fiches directement. */
  seedDocuments() {
    const customer = this.customers[0];
    if (!customer) throw new Error('aucun client');
    const quote = this.buildQuote(
      { customerId: customer.id, lines: [{ productId: 'p-cim', quantity: 3 }] },
      customer,
    );
    this.quotes.unshift(quote);
    const order = this.buildOrder(quote);
    this.orders.push(order);
    quote.status = 'CONVERTED';
    quote.salesOrder = { id: order.id, number: order.number };
    const draft = this.buildQuote(
      { customerId: customer.id, lines: [{ productId: 'p-eau', quantity: 12 }] },
      customer,
    );
    this.quotes.unshift(draft);
    return { quote, draft, order };
  }

  /** Un BL préparé et une facture émise payée en partie, pour ouvrir leurs fiches directement. */
  seedChain(order: S['SalesOrderDetailDto']) {
    const line = order.lines[0];
    if (!line) throw new Error('commande sans ligne');
    const note: S['DeliveryNoteDetailDto'] = {
      id: this.id('bl'),
      number: 'BL-0001',
      status: 'PREPARED',
      customer: order.customer,
      salesOrder: { id: order.id, number: order.number },
      deliveryDate: `${TODAY}T00:00:00.000Z`,
      deliveredAt: null,
      lineCount: 1,
      notes: null,
      cancelReason: null,
      validatedBy: null,
      lines: [
        {
          id: this.id('dl'),
          salesOrderLineId: line.id,
          productId: line.productId ?? null,
          description: line.description,
          quantity: line.quantity,
          unitLabel: line.unitLabel ?? null,
          availableStock: 40,
        },
      ],
      activity: [],
      createdAt: NOW,
      updatedAt: NOW,
    };
    this.deliveryNotes.unshift(note);
    const invoice = this.buildInvoice(order);
    Object.assign(invoice, { number: 'F-0001', status: 'PARTIALLY_PAID', amountPaid: 50000 });
    invoice.balanceDue = invoice.total - invoice.amountPaid;
    invoice.payments.push({
      id: this.id('pay'),
      paymentDate: `${TODAY}T00:00:00.000Z`,
      amount: 50000,
      method: 'MVOLA',
      reference: 'MV-E2E-1',
      note: null,
      cancelledAt: null,
      cancelReason: null,
      createdAt: NOW,
    });
    this.invoices.unshift(invoice);
    return { note, invoice };
  }

  /** Achats de démonstration (audit d'accessibilité). */
  seedPurchases() {
    return this.purchases.seedDemo();
  }

  /** Un produit dormant (alerte de l'accueil, bouton « Préparez des promos pour cet article »). */
  seedDormant() {
    const dormant = this.products[1];
    if (!dormant) throw new Error('aucun produit');
    Object.assign(dormant, { isDormant: true, lastSaleDate: '2026-06-02T00:00:00.000Z' });
    return dormant;
  }

  /** Une facture émise, échue depuis 45 jours, jamais payée : le client apparaît dans « À encaisser ». */
  seedOverdue() {
    const customer = this.customers[0];
    if (!customer) throw new Error('aucun client');
    const { order } = this.seedDocuments();
    const invoice = this.buildInvoice(order);
    Object.assign(invoice, {
      number: 'F-0198',
      status: 'ISSUED',
      isOverdue: true,
      daysOverdue: 45,
      issueDate: '2026-08-21T00:00:00.000Z',
      dueDate: '2026-09-04T00:00:00.000Z',
      validatedAt: '2026-08-21T08:00:00.000Z',
    });
    this.invoices.unshift(invoice);
    customer.balance = invoice.balanceDue;
    customer.overdueAmount = invoice.balanceDue;
    return { customer, invoice };
  }

  async install(page: Page) {
    await page.route(/\/api\/v1\//, (route) => this.handle(route));
  }

  private id(prefix: string) {
    this.seq += 1;
    return `${prefix}-${String(this.seq)}`;
  }

  private async handle(route: Route) {
    const request = route.request();
    const method = request.method();
    if (method === 'OPTIONS') {
      return route.fulfill({
        status: 204,
        headers: {
          ...cors(route),
          'access-control-allow-methods': 'GET,POST,PATCH,PUT,DELETE',
          'access-control-allow-headers': 'content-type',
        },
      });
    }
    const url = new URL(request.url());
    const path = url.pathname.replace(/^.*\/api\/v1/, '');
    this.calls.push({ method, path, body: method === 'GET' ? undefined : request.postDataJSON() });

    if (path.startsWith('/auth/')) return this.auth(route, method, path);
    if (!this.signedIn) return error(route, 401, 'Session expirée.');

    const handled = await this.business(route, request, method, path, url);
    if (handled === false) {
      this.unhandled.push(`${method} ${path}`);
      return error(route, 501, `Route non simulée : ${method} ${path}`);
    }
  }

  private auth(route: Route, method: string, path: string) {
    if (method === 'GET' && path === '/auth/me') {
      return this.signedIn ? json(route, 200, this.user) : error(route, 401, 'Non connecté.');
    }
    if (method === 'POST' && path === '/auth/login') {
      const { identifier, password } = route.request().postDataJSON() as S['LoginDto'];
      if (identifier !== FAKE_LOGIN.identifier || password !== FAKE_LOGIN.password) {
        return error(route, 401, 'Identifiant ou mot de passe incorrect.');
      }
      const otp: S['LoginResponseDto'] = {
        status: 'otp_required',
        challengeId: 'ch-1',
        channel: 'sms',
        destination: '+261 ••• •• 000',
      };
      return json(route, 200, otp);
    }
    if (method === 'POST' && path === '/auth/otp/verify') {
      const { code } = route.request().postDataJSON() as S['VerifyOtpDto'];
      if (code !== FAKE_LOGIN.otp) return error(route, 401, 'Code incorrect ou expiré.');
      this.signedIn = true;
      return json(route, 200, this.user);
    }
    if (method === 'POST' && (path === '/auth/logout' || path === '/auth/logout-all')) {
      this.signedIn = false;
      return json(route, 204);
    }
    this.unhandled.push(`${method} ${path}`);
    return error(route, 501, `Route non simulée : ${method} ${path}`);
  }

  // Une méthode par domaine : renvoie false si la route n'est pas simulée
  private business(route: Route, request: Request, method: string, path: string, url: URL) {
    return (
      this.reference(route, method, path) ??
      this.collectionRoutes(route, request, method, path, url) ??
      this.dashboardRoutes(route, method, path) ??
      this.purchases.handle(route, request, method, path, url) ??
      this.customerRoutes(route, request, method, path, url) ??
      this.productRoutes(route, method, path, url) ??
      this.chainRoutes(route, request, method, path, url) ??
      this.quoteRoutes(route, request, method, path, url) ??
      this.inventoryRoutes(route, request, method, path, url) ??
      false
    );
  }

  private reference(route: Route, method: string, path: string) {
    if (method !== 'GET') return undefined;
    if (path === '/company') return json(route, 200, company);
    if (path === '/payment-terms') return json(route, 200, [paymentTerm]);
    if (path === '/customers/sales-reps') return json(route, 200, [salesRep]);
    if (path === '/product-categories') return json(route, 200, [category]);
    if (path === '/units')
      return json(route, 200, [
        { ...unitSac, productCount: 1 },
        { ...unitPiece, productCount: 1 },
      ]);
    if (path === '/users') return json(route, 200, this.team);
    if (path === '/company/document-sequences') return json(route, 200, this.sequences);
    return undefined;
  }

  /** Factures émises non soldées et échues (le recouvrement raisonne par client). */
  private overdueInvoices(customerId?: string) {
    return this.invoices.filter(
      (invoice) =>
        invoice.isOverdue &&
        invoice.balanceDue > 0 &&
        (invoice.status === 'ISSUED' || invoice.status === 'PARTIALLY_PAID') &&
        (!customerId || invoice.customer.id === customerId),
    );
  }

  /**
   * Dashboard : chiffres calculés sur les factures validées simulées (période ignorée), sections selon le rôle comme
   * l'API (ventes : pas le magasinier ; marge : administrateur ; stock et achats : pas le commercial).
   */
  private dashboardRoutes(route: Route, method: string, path: string) {
    if (method !== 'GET' || !path.startsWith('/dashboard')) return undefined;
    const { role } = this.user;
    const validated = this.invoices.filter(
      (invoice) => invoice.status !== 'DRAFT' && invoice.status !== 'CANCELLED',
    );
    const revenue = validated.reduce((sum, invoice) => sum + invoice.subtotal, 0);
    const overdue = this.overdueInvoices();
    const alerts = this.products.filter((item) => item.stockQuantity <= item.alertThreshold);
    if (path === '/dashboard') {
      const body: S['DashboardDto'] = {
        period: { from: NOW, to: NOW, previousFrom: NOW, previousTo: NOW },
        sales:
          role === 'WAREHOUSE'
            ? null
            : {
                revenue,
                previousRevenue: 0,
                revenueWithTax: validated.reduce((sum, invoice) => sum + invoice.total, 0),
                invoiceCount: validated.length,
                averageInvoice: 0,
                collected: 0,
                previousCollected: 0,
                outstanding: validated.reduce((sum, invoice) => sum + invoice.balanceDue, 0),
                overdueAmount: overdue.reduce((sum, invoice) => sum + invoice.balanceDue, 0),
                quotes: { count: this.quotes.length, amount: 0 },
                quoteConversionRate: null,
                openOrders: { count: this.orders.length, amount: 0 },
                overCreditLimit: 0,
              },
        margin: role === 'ADMIN' ? { grossMargin: 0, marginRate: null, previousGrossMargin: 0 } : null,
        stock:
          role === 'SALES'
            ? null
            : {
                activeProducts: this.products.length,
                lowStockCount: alerts.filter((item) => item.stockQuantity > 0).length,
                outOfStockCount: alerts.filter((item) => item.stockQuantity <= 0).length,
                stockValue: this.products.reduce((sum, item) => sum + (item.stockValue ?? 0), 0),
                deliveriesToDo: 0,
                dormantCount: this.products.filter((item) => item.isDormant).length,
              },
        purchases:
          role === 'SALES'
            ? null
            : {
                ordered: { count: 0, amount: 0, amountWithTax: 0 },
                previousOrderedAmount: 0,
                receivedAmount: 0,
                ordersToReceive: { count: 0, amount: 0 },
                lateOrders: 0,
                receiptsValidated: 0,
                draftReceipts: 0,
              },
      };
      return json(route, 200, body);
    }
    if (path === '/dashboard/sales-chart') {
      const chart: S['SalesChartDto'] = {
        granularity: 'month',
        points: [{ date: '2026-10-01T00:00:00.000Z', revenue, collected: 0, invoiceCount: validated.length }],
      };
      return json(route, 200, chart);
    }
    if (
      path === '/dashboard/top-customers' ||
      path === '/dashboard/top-products' ||
      path === '/dashboard/sales-reps'
    ) {
      return json(route, 200, []);
    }
    if (path === '/dashboard/stock-alerts') {
      const body: S['StockAlertsDto'] = {
        items: alerts.map((item) => ({
          product: { id: item.id, name: item.name, reference: item.reference, unit: item.unit.name },
          stockQuantity: item.stockQuantity,
          alertThreshold: item.alertThreshold,
          status: item.stockQuantity <= 0 ? 'OUT' : 'LOW',
          onOrder: 0,
        })),
        total: alerts.length,
      };
      return json(route, 200, body);
    }
    return undefined;
  }

  private collectionRoutes(route: Route, request: Request, method: string, path: string, url: URL) {
    if (path === '/collection/summary' && method === 'GET') {
      const overdue = this.overdueInvoices();
      const open = this.invoices.filter(
        (invoice) => invoice.status === 'ISSUED' || invoice.status === 'PARTIALLY_PAID',
      );
      const bucket = (label: S['AgingBucketDto']['bucket'], min: number, max: number) => {
        const items = overdue.filter((invoice) => invoice.daysOverdue >= min && invoice.daysOverdue <= max);
        return {
          bucket: label,
          amount: items.reduce((sum, invoice) => sum + invoice.balanceDue, 0),
          invoiceCount: items.length,
        };
      };
      const summary: S['CollectionSummaryDto'] = {
        totalDue: open.reduce((sum, invoice) => sum + invoice.balanceDue, 0),
        overdueAmount: overdue.reduce((sum, invoice) => sum + invoice.balanceDue, 0),
        overdueInvoiceCount: overdue.length,
        overdueCustomerCount: new Set(overdue.map((invoice) => invoice.customer.id)).size,
        aging: [
          bucket('1-30', 1, 30),
          bucket('31-60', 31, 60),
          bucket('61-90', 61, 90),
          bucket('90+', 91, Number.MAX_SAFE_INTEGER),
        ],
        agendaCount: 0,
        pendingPromises: {
          count: this.promises.length,
          amount: this.promises.reduce((s, p) => s + p.amount, 0),
        },
        promisesDueToday: { count: 0, amount: 0 },
        brokenPromises: { count: 0, amount: 0 },
      };
      return json(route, 200, summary);
    }
    if (path === '/collection/agenda' && method === 'GET') return json(route, 200, paginate([], url));
    if (path === '/collection/customers' && method === 'GET') {
      const items: S['CollectionCustomerDto'][] = this.customers
        .filter((customer) => customer.balance > 0)
        .map((customer) => {
          const overdue = this.overdueInvoices(customer.id);
          const last = this.collectionActions.find((action) => action.customer.id === customer.id);
          return {
            customer: { id: customer.id, name: customer.name, phone: customer.phone },
            salesRep: null,
            balance: customer.balance,
            overdueAmount: overdue.reduce((sum, invoice) => sum + invoice.balanceDue, 0),
            overdueInvoiceCount: overdue.length,
            daysOverdue: Math.max(0, ...overdue.map((invoice) => invoice.daysOverdue)),
            lastAction: last
              ? {
                  type: last.type,
                  channel: last.channel ?? null,
                  date: last.createdAt,
                  user: last.createdBy ?? null,
                }
              : null,
            nextActionDate: last?.nextActionDate ?? null,
            pendingPromise: null,
            brokenPromiseCount: 0,
          };
        });
      return json(route, 200, paginate(items, url));
    }
    if (path === '/reminder-templates' && method === 'GET') return json(route, 200, this.reminderTemplates);

    const reminder = /^\/invoices\/([^/]+)\/(reminder|reminders)$/.exec(path);
    if (reminder) {
      const invoice = this.invoices.find((item) => item.id === reminder[1]);
      if (!invoice?.number) return error(route, 404, 'Facture introuvable.');
      const { number } = invoice;
      const customer = this.customers.find((item) => item.id === invoice.customer.id);
      const phone = (customer?.phone ?? '').replace(/^\+/, '');
      const choices = this.reminderTemplates.filter((template) => template.isActive);
      const suggested = [...choices]
        .reverse()
        .find((template) => template.minDaysOverdue <= invoice.daysOverdue);
      const fill = (template: S['ReminderTemplateDto'] | undefined) =>
        (template?.body ?? '')
          .replace('{client}', invoice.customer.name)
          .replace('{numéro}', number)
          .replace('{montant}', `${String(invoice.balanceDue)} Ar`)
          .replace('{date}', '04/09/2026')
          .replace('{entreprise}', company.name);
      const wa = (message: string) => `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
      if (reminder[2] === 'reminder' && method === 'GET') {
        const chosen = choices.find((item) => item.id === url.searchParams.get('templateId')) ?? suggested;
        const message = fill(chosen);
        const reminders = this.collectionActions.filter(
          (action) => action.type === 'REMINDER' && action.invoice?.id === invoice.id,
        );
        const last = reminders[0];
        const preview: S['ReminderPreviewDto'] = {
          invoice: {
            id: invoice.id,
            number,
            dueDate: invoice.dueDate,
            total: invoice.total,
            balanceDue: invoice.balanceDue,
            daysOverdue: invoice.daysOverdue,
          },
          customer: { id: invoice.customer.id, name: invoice.customer.name, phone: customer?.phone ?? '' },
          template: chosen ? { id: chosen.id, name: chosen.name } : null,
          templates: choices.map(({ id, name, minDaysOverdue }) => ({
            id,
            name,
            minDaysOverdue,
            suggested: id === suggested?.id,
          })),
          message,
          whatsappUrl: wa(message),
          reminderCount: reminders.length,
          lastReminder: last
            ? { date: last.createdAt, template: last.template?.name ?? null, user: last.createdBy ?? null }
            : null,
        };
        return json(route, 200, preview);
      }
      if (reminder[2] === 'reminders' && method === 'POST') {
        const input = request.postDataJSON() as S['SendReminderDto'];
        const template = this.reminderTemplates.find((item) => item.id === input.templateId) ?? suggested;
        const message = input.message ?? fill(template);
        if (template) template.usageCount += 1;
        const action: S['CollectionActionDto'] = {
          id: this.id('act'),
          type: 'REMINDER',
          channel: input.channel,
          message,
          customer: { id: invoice.customer.id, name: invoice.customer.name },
          invoice: { id: invoice.id, number },
          template: template ? { id: template.id, name: template.name } : null,
          nextActionDate: input.nextActionDate ? `${input.nextActionDate}T00:00:00.000Z` : null,
          nextActionNote: input.nextActionNote ?? null,
          createdBy: admin.fullName,
          createdAt: NOW,
        };
        this.collectionActions.unshift(action);
        const sent: S['SentReminderDto'] = {
          action,
          message,
          whatsappUrl: input.channel === 'WHATSAPP' ? wa(message) : null,
        };
        return json(route, 201, sent);
      }
      return undefined;
    }

    const customerAction = /^\/customers\/([^/]+)\/(collection-actions|payment-promises)$/.exec(path);
    if (customerAction) {
      const customer = this.customers.find((item) => item.id === customerAction[1]);
      if (!customer) return error(route, 404, 'Client introuvable.');
      const ref = { id: customer.id, name: customer.name };
      if (customerAction[2] === 'collection-actions' && method === 'GET') {
        return json(
          route,
          200,
          paginate(
            this.collectionActions.filter((action) => action.customer.id === customer.id),
            url,
          ),
        );
      }
      if (customerAction[2] === 'collection-actions' && method === 'POST') {
        const input = request.postDataJSON() as S['CreateCollectionActionDto'];
        const action: S['CollectionActionDto'] = {
          id: this.id('act'),
          type: input.type,
          channel: null,
          message: input.message,
          customer: ref,
          invoice: null,
          template: null,
          nextActionDate: input.nextActionDate ? `${input.nextActionDate}T00:00:00.000Z` : null,
          nextActionNote: input.nextActionNote ?? null,
          createdBy: admin.fullName,
          createdAt: NOW,
        };
        this.collectionActions.unshift(action);
        return json(route, 201, action);
      }
      if (customerAction[2] === 'payment-promises' && method === 'POST') {
        const input = request.postDataJSON() as S['CreatePaymentPromiseDto'];
        const invoice = this.invoices.find((item) => item.id === input.invoiceId);
        const promise: S['PaymentPromiseDto'] = {
          id: this.id('prom'),
          customer: ref,
          invoice: invoice?.number ? { id: invoice.id, number: invoice.number } : null,
          promisedDate: `${input.promisedDate}T00:00:00.000Z`,
          amount: input.amount,
          paidAmount: 0,
          comment: input.comment ?? null,
          status: 'PENDING',
          createdBy: admin.fullName,
          createdAt: NOW,
        };
        this.promises.unshift(promise);
        return json(route, 201, promise);
      }
      return undefined;
    }
    if (path === '/payment-promises' && method === 'GET') {
      const customerId = url.searchParams.get('customerId');
      return json(
        route,
        200,
        paginate(
          this.promises.filter((promise) => !customerId || promise.customer.id === customerId),
          url,
        ),
      );
    }
    return undefined;
  }

  private customerRoutes(route: Route, request: Request, method: string, path: string, url: URL) {
    const timeline = /^\/customers\/([^/]+)\/timeline$/.exec(path);
    if (timeline && method === 'GET') {
      // Historique simplifié : devis et factures du client, plus récent d'abord
      const customerId = timeline[1];
      const events: S['TimelineEventDto'][] = [
        ...this.quotes
          .filter((quote) => quote.customer.id === customerId)
          .map((quote) => ({
            id: quote.id,
            type: 'QUOTE' as const,
            date: quote.issueDate,
            title: `Devis ${quote.number}`,
            status: quote.status,
            amount: quote.total,
            document: { type: 'QUOTE' as const, id: quote.id, number: quote.number },
            createdAt: quote.createdAt,
          })),
        ...this.invoices
          .filter((invoice) => invoice.customer.id === customerId)
          .map((invoice) => ({
            id: invoice.id,
            type: 'INVOICE' as const,
            date: invoice.issueDate,
            title: `Facture ${invoice.number ?? ''}`.trim(),
            status: invoice.status,
            amount: invoice.total,
            document: { type: 'INVOICE' as const, id: invoice.id, number: invoice.number ?? '' },
            createdAt: invoice.createdAt,
          })),
      ].sort((a, b) => b.date.localeCompare(a.date));
      return json(route, 200, paginate(events, url));
    }
    if (path === '/customers' && method === 'GET') {
      const q = url.searchParams.get('q');
      const items: S['CustomerListItemDto'][] = this.customers
        .filter((customer) => matches(`${customer.name} ${customer.phone}`, q))
        .map(
          ({
            id,
            type,
            name,
            phone,
            email,
            city,
            salesRep: rep,
            isActive,
            balance,
            overdueAmount,
            creditStatus,
          }) => ({
            id,
            type,
            name,
            phone,
            email,
            city,
            salesRep: rep,
            isActive,
            balance,
            overdueAmount,
            creditStatus,
          }),
        );
      return json(route, 200, paginate(items, url));
    }
    if (path === '/customers' && method === 'POST') {
      const input = request.postDataJSON() as S['CreateCustomerDto'];
      if (!input.confirmDuplicate) {
        const same = this.customers.filter(
          (customer) => customer.name.toLowerCase() === input.name.toLowerCase(),
        );
        if (same.length > 0) {
          return json(route, 409, {
            statusCode: 409,
            message: 'Un client avec ce nom ou ce numéro existe déjà.',
            duplicates: same.map(({ id, name, phone }) => ({ id, name, phone })),
          });
        }
      }
      const created = customerDetail({
        id: this.id('c'),
        type: input.type ?? 'COMPANY',
        name: input.name,
        phone: `+261${input.phone.replace(/\D/g, '').replace(/^0/, '')}`,
        city: input.city ?? null,
        email: input.email ?? null,
      });
      this.customers.push(created);
      return json(route, 201, created);
    }
    const detail = /^\/customers\/([^/]+)$/.exec(path);
    if (detail && method === 'GET') {
      const customer = this.customers.find((item) => item.id === detail[1]);
      return customer ? json(route, 200, customer) : error(route, 404, 'Client introuvable.');
    }
    return undefined;
  }

  private productRoutes(route: Route, method: string, path: string, url: URL) {
    // Photo (21/10) : envoi, retrait (réponse = produit à jour) et image (PNG 1 × 1)
    const photo = /^\/products\/([^/]+)\/photo$/.exec(path);
    if (photo) {
      const item = this.products.find((candidate) => candidate.id === photo[1]);
      if (!item) return error(route, 404, 'Produit introuvable.');
      if (method === 'POST') {
        item.photoUrl = `/api/v1/products/${item.id}/photo?v=${String(Date.now())}`;
        return json(route, 200, this.priced(item));
      }
      if (method === 'DELETE') {
        item.photoUrl = null;
        return json(route, 200, this.priced(item));
      }
      if (!item.photoUrl) return error(route, 404, 'Pas de photo.');
      return route.fulfill({
        status: 200,
        contentType: 'image/png',
        headers: cors(route),
        body: Buffer.from(
          'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
          'base64',
        ),
      });
    }
    // Création (formulaire du stock ou création rapide depuis un document) : référence unique, prix absent = 0
    if (path === '/products' && method === 'POST') {
      const input = route.request().postDataJSON() as S['CreateProductDto'];
      if (this.products.some((item) => item.reference === input.reference)) {
        return json(route, 422, {
          statusCode: 422,
          message: 'Saisie invalide.',
          errors: { reference: ['Cette référence est déjà utilisée.'] },
        });
      }
      const unit = [unitSac, unitPiece].find((item) => item.id === input.unitId);
      if (!unit) return json(route, 422, { statusCode: 422, message: 'Unité inconnue.' });
      const created: S['ProductDto'] = {
        ...product({
          id: `p-${String(this.products.length + 1)}`,
          reference: input.reference,
          name: input.name,
          salePrice: input.salePrice ?? 0,
          stockQuantity: input.initialStock ?? 0,
          unit,
        }),
        purchasePrice: input.purchasePrice ?? 0,
        category: null,
        alertThreshold: input.alertThreshold ?? 0,
        stockStatus: 'OUT',
        stockValue: 0,
      };
      this.products.push(created);
      return json(route, 201, this.priced(created));
    }
    if (method !== 'GET') return undefined;
    if (path === '/products') {
      const q = url.searchParams.get('q');
      return json(
        route,
        200,
        paginate(
          this.products
            .filter((item) => matches(`${item.name} ${item.reference}`, q))
            .filter((item) => url.searchParams.get('dormant') !== 'true' || item.isDormant)
            .map((item) => this.priced(item)),
          url,
        ),
      );
    }
    if (path === '/products/summary') {
      const summary: S['ProductSummaryDto'] = {
        productCount: this.products.length,
        lowCount: this.products.filter((item) => item.stockStatus === 'LOW').length,
        outCount: this.products.filter((item) => item.stockStatus === 'OUT').length,
        dormantCount: this.products.filter((item) => item.isDormant).length,
        stockValue: 0,
      };
      return json(route, 200, summary);
    }
    const detail = /^\/products\/([^/]+)$/.exec(path);
    if (detail) {
      const found = this.products.find((item) => item.id === detail[1]);
      return found ? json(route, 200, this.priced(found)) : error(route, 404, 'Produit introuvable.');
    }
    if (path === '/stock/movements') return json(route, 200, paginate([], url));
    return undefined;
  }

  private quoteRoutes(route: Route, request: Request, method: string, path: string, url: URL) {
    if (path === '/quotes' && method === 'GET') {
      const status = url.searchParams.get('status');
      const items: S['QuoteListItemDto'][] = this.quotes
        .filter((quote) => !status || quote.status === status)
        .map(({ id, number, status, isExpired, customer, salesRep: rep, issueDate, validUntil, total }) => ({
          id,
          number,
          status,
          isExpired,
          customer,
          salesRep: rep,
          issueDate,
          validUntil,
          total,
        }));
      return json(route, 200, {
        ...paginate(items, url),
        counts: statusCounts(this.quotes, [
          'DRAFT',
          'SENT',
          'ACCEPTED',
          'REFUSED',
          'EXPIRED',
          'CONVERTED',
          'CANCELLED',
        ]),
      });
    }
    if (path === '/quotes' && method === 'POST') {
      const input = request.postDataJSON() as S['CreateQuoteDto'];
      const customer = this.customers.find((item) => item.id === input.customerId);
      if (!customer) return error(route, 422, 'Client introuvable.', { customerId: ['Client introuvable.'] });
      const quote = this.buildQuote(input, customer);
      this.quotes.unshift(quote);
      return json(route, 201, quote);
    }
    const detail = /^\/quotes\/([^/]+)(?:\/(send|accept|convert|pdf))?$/.exec(path);
    if (!detail) return this.orderRoutes(route, method, path);
    const quote = this.quotes.find((item) => item.id === detail[1]);
    if (!quote) return error(route, 404, 'Devis introuvable.');
    const action = detail[2];
    if (method === 'GET' && !action) return json(route, 200, quote);
    if (method === 'GET' && action === 'pdf') {
      return route.fulfill({
        status: 200,
        contentType: 'application/pdf',
        headers: cors(route),
        body: '%PDF-1.4\n%%EOF',
      });
    }
    if (method === 'POST' && (action === 'send' || action === 'accept')) {
      const to = action === 'send' ? 'SENT' : 'ACCEPTED';
      this.logStatus(quote, to);
      return json(route, 200, quote);
    }
    if (method === 'POST' && action === 'convert') {
      const order = this.buildOrder(quote);
      this.orders.push(order);
      this.logStatus(quote, 'CONVERTED');
      quote.salesOrder = { id: order.id, number: order.number };
      return json(route, 201, order);
    }
    return undefined;
  }

  private orderRoutes(route: Route, method: string, path: string) {
    const detail = /^\/sales-orders\/([^/]+)$/.exec(path);
    if (!detail || method !== 'GET') return undefined;
    const order = this.orders.find((item) => item.id === detail[1]);
    return order
      ? json(route, 200, { ...order, invoice: this.orderInvoice(order.id) })
      : error(route, 404, 'Commande introuvable.');
  }

  /** Facture d'une commande (hors factures annulées), comme `invoice` de l'API. */
  private orderInvoice(orderId: string): S['OrderInvoiceRefDto'] | null {
    const invoice = this.invoices.find(
      (item) => item.salesOrder?.id === orderId && item.status !== 'CANCELLED',
    );
    return invoice ? { id: invoice.id, number: invoice.number ?? null, status: invoice.status } : null;
  }

  private buildQuote(input: S['CreateQuoteDto'], customer: S['CustomerDetailDto']): S['QuoteDetailDto'] {
    const lines: S['DocumentLineDto'][] = input.lines.map((line, index) => {
      const product = this.products.find((item) => item.id === line.productId);
      const unitPrice = line.unitPrice ?? product?.salePrice ?? 0;
      const gross = Math.round(line.quantity * unitPrice);
      const discount =
        line.discountType === 'PERCENT'
          ? Math.round((gross * (line.discountValue ?? 0)) / 100)
          : line.discountType === 'AMOUNT'
            ? Math.min(gross, line.discountValue ?? 0)
            : 0;
      return {
        id: this.id('ql'),
        position: index + 1,
        productId: line.productId ?? null,
        description: line.description ?? product?.name ?? '',
        quantity: line.quantity,
        unitLabel: line.unitLabel ?? product?.unit.name ?? null,
        unitPrice,
        discountType: line.discountType ?? null,
        discountValue: line.discountValue ?? null,
        vatRate: 0,
        lineSubtotal: gross - discount,
        lineVat: 0,
        lineTotal: gross - discount,
      };
    });
    const subtotal = lines.reduce((sum, line) => sum + line.lineSubtotal, 0);
    const number = `D-${String(this.quotes.length + 1).padStart(4, '0')}`;
    return {
      id: this.id('q'),
      number,
      status: 'DRAFT',
      isExpired: false,
      customer: { id: customer.id, name: customer.name },
      salesRep: customer.salesRep ?? null,
      issueDate: `${input.issueDate ?? TODAY}T00:00:00.000Z`,
      validUntil: `${input.validUntil ?? '2026-11-18'}T00:00:00.000Z`,
      total: subtotal,
      customerReference: input.customerReference ?? null,
      discountType: null,
      discountValue: null,
      subtotal,
      discountAmount: 0,
      vatAmount: 0,
      notes: input.notes ?? null,
      terms: null,
      cancelReason: null,
      salesOrder: null,
      lines,
      activity: [
        { id: this.id('a'), action: 'created', details: null, user: admin.fullName, createdAt: NOW },
      ],
      createdAt: NOW,
      updatedAt: NOW,
    };
  }

  private logStatus(quote: S['QuoteDetailDto'], to: S['QuoteStatus']) {
    // ActivityDto.details est typé « Record<string, never> » dans la spec : forme réelle { from, to }
    const details = { from: quote.status, to } as unknown as Record<string, never>;
    quote.activity.push({
      id: this.id('a'),
      action: 'status_changed',
      details,
      user: admin.fullName,
      createdAt: NOW,
    });
    quote.status = to;
    quote.updatedAt = new Date(Date.parse(quote.updatedAt) + 1000).toISOString();
  }

  private buildOrder(quote: S['QuoteDetailDto']): S['SalesOrderDetailDto'] {
    return {
      id: this.id('so'),
      number: `C-${String(this.orders.length + 1).padStart(4, '0')}`,
      status: 'CONFIRMED',
      customer: quote.customer,
      salesRep: quote.salesRep ?? null,
      quote: { id: quote.id, number: quote.number },
      orderDate: `${TODAY}T00:00:00.000Z`,
      total: quote.total,
      customerReference: quote.customerReference ?? null,
      discountType: null,
      discountValue: null,
      subtotal: quote.subtotal,
      discountAmount: 0,
      vatAmount: 0,
      notes: null,
      cancelReason: null,
      lines: quote.lines.map((line) => ({
        id: this.id('sol'),
        position: line.position,
        productId: line.productId ?? null,
        description: line.description,
        quantity: line.quantity,
        deliveredQuantity: 0,
        preparedQuantity: 0,
        remainingQuantity: line.quantity,
        unitLabel: line.unitLabel ?? null,
        unitPrice: line.unitPrice,
        discountType: line.discountType ?? null,
        discountValue: line.discountValue ?? null,
        vatRate: 0,
        lineSubtotal: line.lineSubtotal,
        lineVat: 0,
        lineTotal: line.lineTotal,
      })),
      deliveryNotes: [],
      activity: [
        {
          id: this.id('a'),
          action: 'created',
          details: { quoteNumber: quote.number } as unknown as Record<string, never>,
          user: admin.fullName,
          createdAt: NOW,
        },
      ],
      createdAt: NOW,
      updatedAt: NOW,
    };
  }

  private pdf(route: Route) {
    return route.fulfill({
      status: 200,
      contentType: 'application/pdf',
      headers: cors(route),
      body: '%PDF-1.4\n%%EOF',
    });
  }

  /** Suite de la chaîne : liste des commandes, BL, factures, paiements (règles constatées sur l'API le 20/10). */
  private chainRoutes(route: Route, request: Request, method: string, path: string, url: URL) {
    if (path === '/sales-orders' && method === 'GET') {
      const items: S['SalesOrderListItemDto'][] = this.orders.map(
        ({ id, number, status, customer, salesRep: rep, quote, orderDate, total }) => ({
          id,
          number,
          status,
          customer,
          salesRep: rep,
          quote,
          orderDate,
          total,
          invoice: this.orderInvoice(id),
        }),
      );
      return json(route, 200, {
        ...paginate(items, url),
        counts: statusCounts(this.orders, ['CONFIRMED', 'PARTIALLY_DELIVERED', 'DELIVERED', 'CANCELLED']),
      });
    }
    if (/^\/sales-orders\/[^/]+\/pdf$/.test(path) && method === 'GET') return this.pdf(route);
    const invoiceOrder = /^\/sales-orders\/([^/]+)\/invoice$/.exec(path);
    if (invoiceOrder && method === 'POST') {
      const order = this.orders.find((item) => item.id === invoiceOrder[1]);
      if (!order) return error(route, 404, 'Commande introuvable.');
      const invoice = this.buildInvoice(order);
      this.invoices.unshift(invoice);
      return json(route, 201, invoice);
    }
    if (path === '/delivery-notes' && method === 'GET') {
      const items: S['DeliveryNoteListItemDto'][] = this.deliveryNotes.map(
        ({ id, number, status, customer, salesOrder, deliveryDate, deliveredAt, lineCount }) => ({
          id,
          number,
          status,
          customer,
          salesOrder,
          deliveryDate,
          deliveredAt,
          lineCount,
        }),
      );
      return json(route, 200, {
        ...paginate(items, url),
        counts: statusCounts(this.deliveryNotes, ['PREPARED', 'DELIVERED', 'CANCELLED']),
      });
    }
    if (path === '/delivery-notes' && method === 'POST') {
      const input = request.postDataJSON() as S['CreateDeliveryNoteDto'];
      const order = this.orders.find((item) => item.id === input.salesOrderId);
      if (!order)
        return error(route, 422, 'Commande introuvable.', { salesOrderId: ['Commande introuvable.'] });
      const lines = (input.lines ?? []).flatMap((input) => {
        const line = order.lines.find((item) => item.id === input.salesOrderLineId);
        if (!line) return [];
        line.preparedQuantity += input.quantity;
        const stock = this.products.find((item) => item.id === line.productId)?.stockQuantity ?? null;
        return [
          {
            id: this.id('dl'),
            salesOrderLineId: line.id,
            productId: line.productId ?? null,
            description: line.description,
            quantity: input.quantity,
            unitLabel: line.unitLabel ?? null,
            availableStock: stock,
          },
        ];
      });
      const note: S['DeliveryNoteDetailDto'] = {
        id: this.id('bl'),
        number: `BL-${String(this.deliveryNotes.length + 1).padStart(4, '0')}`,
        status: 'PREPARED',
        customer: order.customer,
        salesOrder: { id: order.id, number: order.number },
        deliveryDate: `${input.deliveryDate ?? TODAY}T00:00:00.000Z`,
        deliveredAt: null,
        lineCount: lines.length,
        notes: input.notes ?? null,
        cancelReason: null,
        validatedBy: null,
        lines,
        activity: [
          { id: this.id('a'), action: 'created', details: null, user: admin.fullName, createdAt: NOW },
        ],
        createdAt: NOW,
        updatedAt: NOW,
      };
      this.deliveryNotes.unshift(note);
      order.deliveryNotes.push({
        id: note.id,
        number: note.number,
        status: note.status,
        deliveryDate: note.deliveryDate,
      });
      return json(route, 201, note);
    }
    const noteMatch = /^\/delivery-notes\/([^/]+)(?:\/(validate|pdf))?$/.exec(path);
    if (noteMatch) {
      const note = this.deliveryNotes.find((item) => item.id === noteMatch[1]);
      if (!note) return error(route, 404, 'Bon de livraison introuvable.');
      if (method === 'GET' && noteMatch[2] === 'pdf') return this.pdf(route);
      if (method === 'GET' && !noteMatch[2]) return json(route, 200, note);
      if (method === 'POST' && noteMatch[2] === 'validate') {
        const order = this.orders.find((item) => item.id === note.salesOrder?.id);
        for (const line of note.lines) {
          const item = this.products.find((candidate) => candidate.id === line.productId);
          if (item) item.stockQuantity -= line.quantity;
          const orderLine = order?.lines.find((candidate) => candidate.id === line.salesOrderLineId);
          if (orderLine) {
            orderLine.preparedQuantity -= line.quantity;
            orderLine.deliveredQuantity += line.quantity;
            orderLine.remainingQuantity = orderLine.quantity - orderLine.deliveredQuantity;
          }
        }
        note.status = 'DELIVERED';
        note.deliveredAt = NOW;
        note.validatedBy = { id: admin.id, fullName: admin.fullName };
        if (order) {
          order.status = order.lines.every((line) => line.remainingQuantity === 0)
            ? 'DELIVERED'
            : 'PARTIALLY_DELIVERED';
          const ref = order.deliveryNotes.find((item) => item.id === note.id);
          if (ref) ref.status = 'DELIVERED';
        }
        return json(route, 200, note);
      }
      return undefined;
    }
    if (path === '/payments' && method === 'GET') {
      const items: S['PaymentListItemDto'][] = this.invoices.flatMap((invoice) =>
        invoice.payments.map((payment) => ({
          ...payment,
          invoice: { id: invoice.id, number: invoice.number },
          customer: invoice.customer,
        })),
      );
      return json(route, 200, {
        ...paginate(items, url),
        totalAmount: items.filter((item) => !item.cancelledAt).reduce((sum, item) => sum + item.amount, 0),
      });
    }
    if (path === '/invoices' && method === 'GET') {
      // Plusieurs statuts possibles : ?status=ISSUED&status=PARTIALLY_PAID (ou séparés par des virgules)
      const statuses = url.searchParams.getAll('status').flatMap((value) => value.split(','));
      const orderId = url.searchParams.get('salesOrderId');
      const overdueParam = url.searchParams.get('overdue');
      const min = Number(url.searchParams.get('minDaysOverdue') ?? 0);
      const max = Number(url.searchParams.get('maxDaysOverdue') ?? Infinity);
      const overdueIds = new Set(this.overdueInvoices().map((invoice) => invoice.id));
      const selected = this.invoices.filter(
        (invoice) =>
          (statuses.length === 0 || statuses.includes(invoice.status)) &&
          (!orderId || invoice.salesOrder?.id === orderId) &&
          (overdueParam !== 'true' || overdueIds.has(invoice.id)) &&
          (overdueParam !== 'false' || (isUnpaid(invoice) && !overdueIds.has(invoice.id))) &&
          (min === 0 || (invoice.daysOverdue >= min && invoice.daysOverdue <= max)),
      );
      // Suivi de la facture : ses actions de recouvrement, la plus récente d'abord
      const followUp = (id: string): S['InvoiceCollectionDto'] => {
        const actions = this.collectionActions.filter((action) => action.invoice?.id === id);
        const last = actions[0];
        return {
          reminderCount: actions.filter((action) => action.type === 'REMINDER').length,
          lastAction: last ? { type: last.type, channel: last.channel ?? null, date: last.createdAt } : null,
          nextActionDate: actions.find((action) => action.nextActionDate)?.nextActionDate ?? null,
        };
      };
      const items: S['InvoiceListRowDto'][] = selected.map((invoice) => ({
        id: invoice.id,
        number: invoice.number,
        status: invoice.status,
        isOverdue: invoice.isOverdue,
        daysOverdue: invoice.daysOverdue,
        customer: invoice.customer,
        salesRep: invoice.salesRep,
        issueDate: invoice.issueDate,
        dueDate: invoice.dueDate,
        total: invoice.total,
        amountPaid: invoice.amountPaid,
        balanceDue: invoice.balanceDue,
        collection: followUp(invoice.id),
      }));
      const counted = selected.filter(
        (invoice) => invoice.status !== 'DRAFT' && invoice.status !== 'CANCELLED',
      );
      return json(route, 200, {
        ...paginate(items, url),
        totals: {
          total: counted.reduce((sum, invoice) => sum + invoice.total, 0),
          balanceDue: counted.reduce((sum, invoice) => sum + invoice.balanceDue, 0),
        },
        counts: {
          ...statusCounts(this.invoices, ['DRAFT', 'ISSUED', 'PARTIALLY_PAID', 'PAID', 'CANCELLED']),
          overdue: overdueIds.size,
          upcoming: this.invoices.filter((invoice) => isUnpaid(invoice) && !overdueIds.has(invoice.id))
            .length,
        },
      });
    }
    const invoiceMatch = /^\/invoices\/([^/]+)(?:\/(validate|pdf|payments))?$/.exec(path);
    if (invoiceMatch) {
      const invoice = this.invoices.find((item) => item.id === invoiceMatch[1]);
      if (!invoice) return error(route, 404, 'Facture introuvable.');
      const action = invoiceMatch[2];
      if (method === 'GET' && action === 'pdf') return this.pdf(route);
      if (method === 'GET' && !action) return json(route, 200, invoice);
      if (method === 'POST' && action === 'validate') {
        const issued = this.invoices.filter((item) => item.number !== null).length;
        invoice.number = `F-${String(issued + 1).padStart(4, '0')}`;
        invoice.status = 'ISSUED';
        invoice.validatedAt = NOW;
        return json(route, 200, invoice);
      }
      if (method === 'POST' && action === 'payments') {
        const input = request.postDataJSON() as S['CreatePaymentDto'];
        if (input.amount > invoice.balanceDue) {
          return error(route, 422, 'Le montant dépasse le reste à payer.', {
            amount: ['Le montant dépasse le reste à payer.'],
          });
        }
        invoice.payments.push({
          id: this.id('pay'),
          paymentDate: `${input.paymentDate ?? TODAY}T00:00:00.000Z`,
          amount: input.amount,
          method: input.method,
          reference: input.reference ?? null,
          note: input.note ?? null,
          cancelledAt: null,
          cancelReason: null,
          createdAt: NOW,
        });
        invoice.amountPaid += input.amount;
        invoice.balanceDue = invoice.total - invoice.amountPaid;
        invoice.status = invoice.balanceDue === 0 ? 'PAID' : 'PARTIALLY_PAID';
        invoice.paidAt = invoice.balanceDue === 0 ? NOW : null;
        return json(route, 201, invoice);
      }
      return undefined;
    }
    return undefined;
  }

  private buildInvoice(order: S['SalesOrderDetailDto']): S['InvoiceDetailDto'] {
    const total = order.total ?? 0;
    return {
      id: this.id('inv-f'),
      number: null,
      status: 'DRAFT',
      isOverdue: false,
      daysOverdue: 0,
      customer: order.customer,
      salesRep: order.salesRep ?? null,
      issueDate: `${TODAY}T00:00:00.000Z`,
      dueDate: '2026-11-18T00:00:00.000Z',
      total,
      amountPaid: 0,
      balanceDue: total,
      customerReference: order.customerReference ?? null,
      salesOrder: { id: order.id, number: order.number },
      quote: order.quote ?? null,
      discountType: null,
      discountValue: null,
      subtotal: order.subtotal ?? 0,
      discountAmount: 0,
      vatAmount: 0,
      notes: null,
      terms: null,
      cancelReason: null,
      validatedAt: null,
      paidAt: null,
      lines: order.lines.map((line) => ({
        id: this.id('fl'),
        position: line.position,
        productId: line.productId ?? null,
        description: line.description,
        quantity: line.quantity,
        unitLabel: line.unitLabel ?? null,
        unitPrice: line.unitPrice ?? 0,
        discountType: null,
        discountValue: null,
        vatRate: 0,
        lineSubtotal: line.lineSubtotal ?? 0,
        lineVat: 0,
        lineTotal: line.lineTotal ?? 0,
      })),
      payments: [],
      deliveryNotes: order.deliveryNotes,
      activity: [
        { id: this.id('a'), action: 'created', details: null, user: admin.fullName, createdAt: NOW },
      ],
      createdAt: NOW,
      updatedAt: NOW,
    };
  }

  private inventoryRoutes(route: Route, request: Request, method: string, path: string, url: URL) {
    if (path === '/inventories' && method === 'GET') {
      const items: S['InventoryListItemDto'][] = this.inventories.map(
        ({ id, number, status, category: scope, lineCount, countedCount, createdAt, validatedAt }) => ({
          id,
          number,
          status,
          category: scope,
          lineCount,
          countedCount,
          createdAt,
          validatedAt,
        }),
      );
      return json(route, 200, paginate(items, url));
    }
    if (path === '/inventories' && method === 'POST') {
      const input = request.postDataJSON() as S['CreateInventoryDto'];
      const inventory: S['InventoryDetailDto'] = {
        id: this.id('inv'),
        number: `INV-${String(this.inventories.length + 1).padStart(4, '0')}`,
        status: 'IN_PROGRESS',
        category: input.categoryId ? { id: category.id, name: category.name } : null,
        lineCount: this.products.length,
        countedCount: 0,
        createdAt: NOW,
        validatedAt: null,
        notes: input.notes ?? null,
        lines: this.products.map((item) => ({
          id: this.id('il'),
          productId: item.id,
          reference: item.reference,
          name: item.name,
          unit: item.unit.name,
          allowDecimals: item.unit.allowDecimals,
          theoreticalQuantity: item.stockQuantity,
          countedQuantity: null,
          difference: null,
          reason: null,
          countedAt: null,
        })),
      };
      this.inventories.unshift(inventory);
      return json(route, 201, inventory);
    }
    const match = /^\/inventories\/([^/]+)(?:\/(validate)|\/lines\/([^/]+))?$/.exec(path);
    if (!match) return undefined;
    const inventory = this.inventories.find((item) => item.id === match[1]);
    if (!inventory) return error(route, 404, 'Inventaire introuvable.');
    if (method === 'GET' && !match[2] && !match[3]) return json(route, 200, inventory);
    if (method === 'PATCH' && match[3]) {
      const line = inventory.lines.find((item) => item.id === match[3]);
      if (!line) return error(route, 404, 'Ligne introuvable.');
      const input = request.postDataJSON() as S['CountLineDto'];
      const difference = input.countedQuantity - line.theoreticalQuantity;
      // Comme l'API (21/10) : comptage accepté sans motif, motif exigé à la validation ; unité entière respectée
      if (!line.allowDecimals && !Number.isInteger(input.countedQuantity)) {
        const message = `Quantité entière attendue : l’unité « ${line.unit} » ne se fractionne pas.`;
        return error(route, 422, message, { countedQuantity: [message] });
      }
      Object.assign(line, {
        countedQuantity: input.countedQuantity,
        difference,
        reason: input.reason ?? null,
        countedAt: NOW,
      });
      inventory.countedCount = inventory.lines.filter((item) => item.countedQuantity != null).length;
      return json(route, 200, inventory);
    }
    if (method === 'POST' && match[2] === 'validate') {
      if (inventory.countedCount < inventory.lineCount) {
        return error(route, 422, 'Comptez toutes les lignes avant de valider.', {
          lines: ['Lignes non comptées.'],
        });
      }
      const missing = inventory.lines.filter((line) => (line.difference ?? 0) !== 0 && !line.reason?.trim());
      if (missing.length > 0) {
        const message = `${String(missing.length)} écart(s) sans motif : ${missing.map((line) => line.reference).join(', ')}. Indiquez le motif avant de valider.`;
        return error(route, 422, message, { lines: [message] });
      }
      inventory.status = 'VALIDATED';
      inventory.validatedAt = NOW;
      for (const line of inventory.lines) {
        const item = this.products.find((candidate) => candidate.id === line.productId);
        if (item && line.countedQuantity != null) item.stockQuantity = line.countedQuantity;
      }
      return json(route, 200, inventory);
    }
    return undefined;
  }
}
