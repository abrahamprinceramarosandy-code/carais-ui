import { useQuery } from '@tanstack/react-query';
import { useCallback } from 'react';
import { api } from '@/shared/api/client';
import { unwrap } from '@/shared/api/errors';
import type { components } from '@/shared/api/schema';

export type PaymentTerm = components['schemas']['PaymentTermDto'];
export type UserRef = components['schemas']['UserRefDto'];
export type ReferenceItem = components['schemas']['ReferenceItemDto'];
export type CompanySettings = components['schemas']['CompanyDto'];

/** Listes de référence partagées entre modules (clients, stock, ventes, paramètres). */
export const referenceKeys = {
  paymentTerms: ['reference', 'payment-terms'] as const,
  salesReps: ['reference', 'sales-reps'] as const,
  categories: ['reference', 'product-categories'] as const,
  units: ['reference', 'units'] as const,
  company: ['reference', 'company'] as const,
};

/** Catégories de produits (« Boissons »…), gérées dans les paramètres. */
export function useProductCategories() {
  return useQuery({
    queryKey: referenceKeys.categories,
    queryFn: ({ signal }) => unwrap(api.GET('/api/v1/product-categories', { signal })),
    staleTime: 5 * 60_000,
  });
}

/** Unités (pièce, kg, litre, carton…), gérées dans les paramètres. */
export function useUnits() {
  return useQuery({
    queryKey: referenceKeys.units,
    queryFn: ({ signal }) => unwrap(api.GET('/api/v1/units', { signal })),
    staleTime: 5 * 60_000,
  });
}

/**
 * Unité par son nom (unique : l'API refuse les doublons). Sert aux documents d'achat, dont les lignes ne donnent
 * que le nom de l'unité et pas `allowDecimals`.
 */
export function useUnitByName() {
  const units = useUnits();
  return useCallback((name: string) => units.data?.find((unit) => unit.name === name), [units.data]);
}

/** Conditions de paiement actives (« Comptant », « 30 jours »…). */
export function usePaymentTerms() {
  return useQuery({
    queryKey: referenceKeys.paymentTerms,
    queryFn: ({ signal }) => unwrap(api.GET('/api/v1/payment-terms', { signal })),
    staleTime: 5 * 60_000,
  });
}

/** Commerciaux et administrateurs actifs (commercial responsable d'un client). */
export function useSalesReps(enabled = true) {
  return useQuery({
    queryKey: referenceKeys.salesReps,
    queryFn: ({ signal }) => unwrap(api.GET('/api/v1/customers/sales-reps', { signal })),
    staleTime: 5 * 60_000,
    enabled,
  });
}

/**
 * Réglages de l'entreprise (GET /company) lus hors des paramètres : TVA par défaut, moyens de paiement acceptés.
 * La route peut être refusée à un rôle : pas de nouvel essai, chaque écran prévoit un repli (`data` absent).
 */
export function useCompanySettings<T>(select: (company: CompanySettings) => T, enabled = true) {
  return useQuery({
    queryKey: referenceKeys.company,
    queryFn: ({ signal }) => unwrap(api.GET('/api/v1/company', { signal })),
    select,
    enabled,
    staleTime: 5 * 60_000,
    retry: false,
  });
}
