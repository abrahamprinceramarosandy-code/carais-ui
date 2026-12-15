import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import { unwrap, unwrapEmpty } from '@/shared/api/errors';
import { customerKeys } from './keys';
import type { ContactInput, CreateCustomerInput, CustomerDetail, UpdateCustomerInput } from './types';

/** Met la fiche en cache avec la réponse de l'API et invalide les listes. */
function useCustomerCache() {
  const queryClient = useQueryClient();
  return {
    setDetail: (customer: CustomerDetail) => {
      queryClient.setQueryData(customerKeys.detail(customer.id), customer);
    },
    invalidateDetail: (id: string) => queryClient.invalidateQueries({ queryKey: customerKeys.detail(id) }),
    invalidateLists: () => queryClient.invalidateQueries({ queryKey: customerKeys.lists() }),
  };
}

/** POST /customers : 409 si un client semblable existe (renvoyer avec confirmDuplicate: true). */
export function useCreateCustomer() {
  const cache = useCustomerCache();
  return useMutation({
    mutationFn: (body: CreateCustomerInput) => unwrap(api.POST('/api/v1/customers', { body })),
    onSuccess: async (customer) => {
      cache.setDetail(customer);
      await cache.invalidateLists();
    },
  });
}

export function useUpdateCustomer(id: string) {
  const cache = useCustomerCache();
  return useMutation({
    mutationFn: (body: UpdateCustomerInput) =>
      unwrap(api.PATCH('/api/v1/customers/{id}', { params: { path: { id } }, body })),
    onSuccess: async (customer) => {
      cache.setDetail(customer);
      await cache.invalidateLists();
    },
  });
}

export function useSaveContact(customerId: string) {
  const cache = useCustomerCache();
  return useMutation({
    mutationFn: ({ contactId, body }: { contactId?: string; body: ContactInput }) =>
      contactId
        ? unwrap(
            api.PATCH('/api/v1/customers/{id}/contacts/{contactId}', {
              params: { path: { id: customerId, contactId } },
              body,
            }),
          )
        : unwrap(api.POST('/api/v1/customers/{id}/contacts', { params: { path: { id: customerId } }, body })),
    onSuccess: () => cache.invalidateDetail(customerId),
  });
}

export function useDeleteContact(customerId: string) {
  const cache = useCustomerCache();
  return useMutation({
    mutationFn: (contactId: string) =>
      unwrapEmpty(
        api.DELETE('/api/v1/customers/{id}/contacts/{contactId}', {
          params: { path: { id: customerId, contactId } },
        }),
      ),
    onSuccess: () => cache.invalidateDetail(customerId),
  });
}
