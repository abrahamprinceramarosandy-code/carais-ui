import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import { invalidateSummaries, QUERY_ROOTS } from '@/shared/api/query-roots';
import { unwrap } from '@/shared/api/errors';
import { collectionKeys } from './keys';
import type { CreateCollectionActionInput, CreatePaymentPromiseInput, SendReminderInput } from './types';

/**
 * Une relance, une promesse ou une action change la synthèse, l'agenda, la ligne du client et son
 * historique (module Clients).
 */
function useRefresh() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: collectionKeys.all }),
      queryClient.invalidateQueries({ queryKey: QUERY_ROOTS.customers }),
      invalidateSummaries(queryClient),
    ]);
}

/** Relance enregistrée dans l'historique du client ; canal WHATSAPP : l'API renvoie le lien wa.me. */
export function useSendReminder(invoiceId: string) {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (body: SendReminderInput) =>
      unwrap(api.POST('/api/v1/invoices/{id}/reminders', { params: { path: { id: invoiceId } }, body })),
    onSuccess: refresh,
  });
}

/** Appel ou note, avec prochaine action facultative (elle apparaît dans l'agenda). */
export function useCreateCollectionAction(customerId: string) {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (body: CreateCollectionActionInput) =>
      unwrap(
        api.POST('/api/v1/customers/{id}/collection-actions', { params: { path: { id: customerId } }, body }),
      ),
    onSuccess: refresh,
  });
}

export function useCreatePromise(customerId: string) {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (body: CreatePaymentPromiseInput) =>
      unwrap(
        api.POST('/api/v1/customers/{id}/payment-promises', { params: { path: { id: customerId } }, body }),
      ),
    onSuccess: refresh,
  });
}

export function useCancelPromise() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      unwrap(
        api.POST('/api/v1/payment-promises/{id}/cancel', { params: { path: { id } }, body: { reason } }),
      ),
    onSuccess: refresh,
  });
}
