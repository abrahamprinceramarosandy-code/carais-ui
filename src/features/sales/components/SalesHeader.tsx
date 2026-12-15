import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { can, type Permission } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { PageHeader } from '@/shared/ui/PageHeader';
import { SectionNav } from '@/shared/ui/SectionNav';

const TABS = [
  { to: '/ventes/devis', label: 'nav.quotes', permission: 'sales.view' },
  { to: '/ventes/commandes', label: 'nav.orders', permission: 'orders.view' },
  { to: '/ventes/livraisons', label: 'nav.deliveries', permission: 'deliveryNotes.view' },
  { to: '/ventes/factures', label: 'nav.invoices', permission: 'sales.view' },
  { to: '/ventes/paiements', label: 'nav.payments', permission: 'sales.view' },
] as const satisfies readonly { to: string; label: string; permission: Permission }[];

/** En-tête « Ventes » et onglets des documents, selon le rôle (magasinier : commandes et livraisons). */
export function SalesHeader({ actions }: { actions?: ReactNode }) {
  const { t } = useTranslation('sales');
  const { role } = useCurrentUser();
  const links = TABS.filter((tab) => can(role, tab.permission)).map((tab) => ({
    to: tab.to,
    label: t(tab.label),
  }));
  return (
    <>
      <PageHeader title={t('title')} description={t('description')} actions={actions} />
      <SectionNav label={t('nav.label')} links={links} />
    </>
  );
}
