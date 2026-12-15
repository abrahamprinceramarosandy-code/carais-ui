import { FormSkeleton } from '@/shared/ui/FormSkeleton';
import { useCustomerOption, useProductsByIds } from '../api/queries';
import type { ProductOption } from '../api/types';
import type { DocumentFormValues, DocumentKind } from '../schemas/document-schema';
import { DocumentEditorForm } from './DocumentEditorForm';

interface DocumentEditLoaderProps {
  kind: DocumentKind;
  document: {
    customer: { id: string; name: string };
    salesRep?: { id: string; fullName: string } | null;
    lines: readonly { productId?: string | null }[];
  };
  defaultValues: DocumentFormValues;
  onSubmit: (values: DocumentFormValues) => Promise<void>;
  cancelHref: string;
  submitting: boolean;
}

/**
 * Modification d'un document existant : le formulaire garde le client et les produits du premier
 * rendu, on les attend. Un produit ou un client introuvable n'empêche pas la modification.
 */
export function DocumentEditLoader({
  kind,
  document,
  defaultValues,
  onSubmit,
  cancelHref,
  submitting,
}: DocumentEditLoaderProps) {
  const customer = useCustomerOption(document.customer.id);
  const products = useProductsByIds(
    document.lines.flatMap((line) => (line.productId ? [line.productId] : [])),
  );
  if (customer.isPending || products.some((query) => query.isPending)) return <FormSkeleton />;
  const initialProducts = products.flatMap((query): ProductOption[] => (query.data ? [query.data] : []));

  return (
    <DocumentEditorForm
      kind={kind}
      mode="edit"
      defaultValues={defaultValues}
      initialCustomer={
        customer.data ?? {
          ...document.customer,
          phone: '',
          city: null,
          balance: 0,
          salesRep: document.salesRep ?? null,
        }
      }
      initialProducts={initialProducts}
      onSubmit={onSubmit}
      cancelHref={cancelHref}
      submitting={submitting}
    />
  );
}
