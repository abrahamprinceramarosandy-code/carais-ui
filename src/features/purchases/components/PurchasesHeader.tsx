import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { can, type Permission } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { PageHeader } from '@/shared/ui/PageHeader';
import { SectionNav } from '@/shared/ui/SectionNav';

const TABS = [
  { to: '/achats/demandes-de-prix', label: 'nav.priceRequests', permission: 'purchases.view' },
  { to: '/achats/bons-de-commande', label: 'nav.orders', permission: 'purchases.view' },
  { to: '/achats/receptions', label: 'nav.receipts', permission: 'purchases.view' },
  { to: '/achats/fournisseurs', label: 'nav.suppliers', permission: 'purchases.view' },
] as const satisfies readonly { to: string; label: string; permission: Permission }[];

/** En-tête « Achats » et onglets des documents, selon le rôle. */
export function PurchasesHeader({ actions }: { actions?: ReactNode }) {
  const { t } = useTranslation('purchases');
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
