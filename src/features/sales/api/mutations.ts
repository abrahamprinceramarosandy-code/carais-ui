import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import { invalidateSummaries, QUERY_ROOTS } from '@/shared/api/query-roots';
import { unwrap, unwrapEmpty } from '@/shared/api/errors';
import { salesKeys } from './keys';
import type {
  CreateCustomerInput,
  CreateDeliveryNoteInput,
  CreateInvoiceInput,
  CreatePaymentInput,
  CreateQuoteInput,
  CreateSalesOrderInput,
  DeliveryNote,
  Invoice,
  Quote,
  SalesOrder,
  UpdateDeliveryNoteInput,
  UpdateInvoiceInput,
  UpdateQuoteInput,
  UpdateSalesOrderInput,
} from './types';

/** Met la fiche en cache avec la réponse de l'API (statut, totaux, journal) et rafraîchit les listes. */
function useQuoteCache() {
  const queryClient = useQueryClient();
  return async (quote: Quote) => {
    queryClient.setQueryData(salesKeys.quote(quote.id), quote);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: salesKeys.quoteLists() }),
      invalidateSummaries(queryClient),
    ]);
  };
}

/** Le numéro (D-0001…) est attribué dès la création, brouillon compris. */
export function useCreateQuote() {
  const cache = useQuoteCache();
  return useMutation({
    mutationFn: (body: CreateQuoteInput) => unwrap(api.POST('/api/v1/quotes', { body })),
    onSuccess: cache,
  });
}

/** Brouillon seulement (422 sinon). Les lignes envoyées remplacent toutes les lignes. */
export function useUpdateQuote(id: string) {
  const cache = useQuoteCache();
  return useMutation({
    mutationFn: (body: UpdateQuoteInput) =>
      unwrap(api.PATCH('/api/v1/quotes/{id}', { params: { path: { id } }, body })),
    onSuccess: cache,
  });
}

export type QuoteTransition =
  | { action: 'send' }
  | { action: 'accept' }
  | { action: 'refuse'; reason: string }
  | { action: 'cancel'; reason: string };

/** Changements de statut (brouillon → envoyé → accepté / refusé, annulation). */
export function useQuoteTransition(id: string) {
  const cache = useQuoteCache();
  return useMutation({
    mutationFn: (transition: QuoteTransition) => {
      const params = { path: { id } };
      switch (transition.action) {
        case 'send':
          return unwrap(api.POST('/api/v1/quotes/{id}/send', { params }));
        case 'accept':
          return unwrap(api.POST('/api/v1/quotes/{id}/accept', { params }));
        case 'refuse':
          // Motif facultatif : vide → null
          return unwrap(
            api.POST('/api/v1/quotes/{id}/refuse', { params, body: { reason: transition.reason || null } }),
          );
        case 'cancel':
          return unwrap(
            api.POST('/api/v1/quotes/{id}/cancel', { params, body: { reason: transition.reason } }),
          );
      }
    },
    onSuccess: cache,
  });
}

/** Nouveau brouillon daté du jour, mêmes lignes, nouveau numéro. */
export function useDuplicateQuote(id: string) {
  const cache = useQuoteCache();
  return useMutation({
    mutationFn: () => unwrap(api.POST('/api/v1/quotes/{id}/duplicate', { params: { path: { id } } })),
    onSuccess: cache,
  });
}

/** Devis envoyé ou accepté → commande. Le devis passe « transformé en commande ». */
export function useConvertQuote(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => unwrap(api.POST('/api/v1/quotes/{id}/convert', { params: { path: { id } }, body: {} })),
    onSuccess: async (order) => {
      queryClient.setQueryData(salesKeys.order(order.id), order);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: salesKeys.quote(id) }),
        queryClient.invalidateQueries({ queryKey: salesKeys.quoteLists() }),
      ]);
    },
  });
}

/** Création rapide d'un client depuis l'éditeur (409 si un client semblable existe : confirmDuplicate). */
export function useQuickCreateCustomer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateCustomerInput) => unwrap(api.POST('/api/v1/customers', { body })),
    onSuccess: async (customer) => {
      queryClient.setQueryData(salesKeys.customer(customer.id), customer);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: salesKeys.customerOptionLists() }),
        queryClient.invalidateQueries({ queryKey: QUERY_ROOTS.customers }),
      ]);
    },
  });
}

// --- Commandes, bons de livraison, factures, paiements -----------------------------------------

interface RefreshOptions {
  stock?: boolean;
}

/**
 * Un document de vente modifie souvent les autres (commande livrée, facture payée, encours du client,
 * stock) : la réponse de l'API remplace la fiche, le reste est rafraîchi.
 */
function useSalesCache() {
  const queryClient = useQueryClient();
  const refresh = async ({ stock = false }: RefreshOptions = {}) => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: salesKeys.all, refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: QUERY_ROOTS.customers }),
      // « À encaisser » : factures validées, paiements et annulations changent les restes dus
      queryClient.invalidateQueries({ queryKey: QUERY_ROOTS.collections }),
      invalidateSummaries(queryClient),
      ...(stock ? [queryClient.invalidateQueries({ queryKey: QUERY_ROOTS.stock })] : []),
    ]);
  };
  return {
    refresh,
    order: (order: SalesOrder) => {
      queryClient.setQueryData(salesKeys.order(order.id), order);
      return refresh();
    },
    deliveryNote: (note: DeliveryNote, options?: RefreshOptions) => {
      queryClient.setQueryData(salesKeys.deliveryNote(note.id), note);
      return refresh(options);
    },
    invoice: (invoice: Invoice, options?: RefreshOptions) => {
      queryClient.setQueryData(salesKeys.invoice(invoice.id), invoice);
      return refresh(options);
    },
  };
}

export function useCreateOrder() {
  const cache = useSalesCache();
  return useMutation({
    mutationFn: (body: CreateSalesOrderInput) => unwrap(api.POST('/api/v1/sales-orders', { body })),
    onSuccess: (order) => cache.order(order),
  });
}

/**
 * Tant qu'aucun BL n'existe (422 sinon). L'API régénère les identifiants des lignes à chaque
 * modification : la fiche est remplacée par la réponse.
 */
export function useUpdateOrder(id: string) {
  const cache = useSalesCache();
  return useMutation({
    mutationFn: (body: UpdateSalesOrderInput) =>
      unwrap(api.PATCH('/api/v1/sales-orders/{id}', { params: { path: { id } }, body })),
    onSuccess: (order) => cache.order(order),
  });
}

/** Motif obligatoire ; le devis d'origine redevient « accepté ». */
export function useCancelOrder(id: string) {
  const cache = useSalesCache();
  return useMutation({
    mutationFn: (reason: string) =>
      unwrap(api.POST('/api/v1/sales-orders/{id}/cancel', { params: { path: { id } }, body: { reason } })),
    onSuccess: (order) => cache.order(order),
  });
}

/** Brouillon de facture reprenant la commande (une seule facture par commande). */
export function useInvoiceOrder(id: string) {
  const cache = useSalesCache();
  return useMutation({
    mutationFn: () =>
      unwrap(api.POST('/api/v1/sales-orders/{id}/invoice', { params: { path: { id } }, body: {} })),
    onSuccess: (invoice) => cache.invoice(invoice),
  });
}

/** BL préparé depuis une commande ; sans lignes, tout le reste à livrer est repris. */
export function useCreateDeliveryNote() {
  const cache = useSalesCache();
  return useMutation({
    mutationFn: (body: CreateDeliveryNoteInput) => unwrap(api.POST('/api/v1/delivery-notes', { body })),
    onSuccess: (note) => cache.deliveryNote(note),
  });
}

export function useUpdateDeliveryNote(id: string) {
  const cache = useSalesCache();
  return useMutation({
    mutationFn: (body: UpdateDeliveryNoteInput) =>
      unwrap(api.PATCH('/api/v1/delivery-notes/{id}', { params: { path: { id } }, body })),
    onSuccess: (note) => cache.deliveryNote(note),
  });
}

export type DeliveryNoteTransition = { action: 'validate' } | { action: 'cancel'; reason: string };

/** Validation = sortie de stock (refusée sans rien enregistrer si le stock manque) ; annulation d'un BL préparé. */
export function useDeliveryNoteTransition(id: string) {
  const cache = useSalesCache();
  return useMutation({
    mutationFn: (transition: DeliveryNoteTransition) => {
      const params = { path: { id } };
      return transition.action === 'validate'
        ? unwrap(api.POST('/api/v1/delivery-notes/{id}/validate', { params }))
        : unwrap(
            api.POST('/api/v1/delivery-notes/{id}/cancel', { params, body: { reason: transition.reason } }),
          );
    },
    onSuccess: (note) => cache.deliveryNote(note, { stock: true }),
  });
}

/** Facture directe en brouillon (sans numéro). */
export function useCreateInvoice() {
  const cache = useSalesCache();
  return useMutation({
    mutationFn: (body: CreateInvoiceInput) => unwrap(api.POST('/api/v1/invoices', { body })),
    onSuccess: (invoice) => cache.invoice(invoice),
  });
}

/** Brouillon seulement (422 sinon). */
export function useUpdateInvoice(id: string) {
  const cache = useSalesCache();
  return useMutation({
    mutationFn: (body: UpdateInvoiceInput) =>
      unwrap(api.PATCH('/api/v1/invoices/{id}', { params: { path: { id } }, body })),
    onSuccess: (invoice) => cache.invoice(invoice),
  });
}

/** Suppression d'un brouillon (une facture validée s'annule, elle ne se supprime pas). */
export function useDeleteInvoice(id: string) {
  const queryClient = useQueryClient();
  const cache = useSalesCache();
  return useMutation({
    mutationFn: () => unwrapEmpty(api.DELETE('/api/v1/invoices/{id}', { params: { path: { id } } })),
    onSuccess: async () => {
      queryClient.removeQueries({ queryKey: salesKeys.invoice(id) });
      await cache.refresh();
    },
  });
}

export type InvoiceTransition = { action: 'validate' } | { action: 'cancel'; reason: string };

/**
 * Validation : numéro définitif ; facture directe, livraison automatique et sortie de stock.
 * Annulation (motif) : facture validée sans paiement, administrateur seulement ; le stock est remis.
 */
export function useInvoiceTransition(id: string) {
  const cache = useSalesCache();
  return useMutation({
    mutationFn: (transition: InvoiceTransition) => {
      const params = { path: { id } };
      return transition.action === 'validate'
        ? unwrap(api.POST('/api/v1/invoices/{id}/validate', { params }))
        : unwrap(api.POST('/api/v1/invoices/{id}/cancel', { params, body: { reason: transition.reason } }));
    },
    onSuccess: (invoice) => cache.invoice(invoice, { stock: true }),
  });
}

/** Paiement total ou partiel ; renvoie la facture à jour (statut, reste dû). */
export function useRecordPayment(invoiceId: string) {
  const cache = useSalesCache();
  return useMutation({
    mutationFn: (body: CreatePaymentInput) =>
      unwrap(api.POST('/api/v1/invoices/{id}/payments', { params: { path: { id: invoiceId } }, body })),
    onSuccess: (invoice) => cache.invoice(invoice),
  });
}

/** Annulation d'un paiement (motif obligatoire) ; renvoie la facture à jour. */
export function useCancelPayment() {
  const cache = useSalesCache();
  return useMutation({
    mutationFn: ({ paymentId, reason }: { paymentId: string; reason: string }) =>
      unwrap(
        api.POST('/api/v1/payments/{id}/cancel', { params: { path: { id: paymentId } }, body: { reason } }),
      ),
    onSuccess: (invoice) => cache.invoice(invoice),
  });
}
