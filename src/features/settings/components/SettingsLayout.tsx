import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/shared/ui/PageHeader';
import { PageTitle } from '@/shared/ui/PageTitle';
import { SectionNav } from '@/shared/ui/SectionNav';

interface SettingsLayoutProps {
  /** Titre de la section (onglet du navigateur). */
  sectionTitle: string;
  /** Action principale de la section (ex. « Inviter une personne »). */
  actions?: ReactNode;
  children: ReactNode;
}

/** En-tête « Paramètres » et pastilles des sections, communs à toutes les pages de paramètres. */
export function SettingsLayout({ sectionTitle, actions, children }: SettingsLayoutProps) {
  const { t } = useTranslation('settings');
  const links = [
    { to: '/parametres/entreprise', label: t('nav.company') },
    { to: '/parametres/factures', label: t('nav.invoicing') },
    { to: '/parametres/equipe', label: t('nav.team') },
    { to: '/parametres/conditions-de-paiement', label: t('nav.paymentTerms') },
    { to: '/parametres/categories-et-unites', label: t('nav.catalog') },
    { to: '/parametres/relances', label: t('nav.reminders') },
  ];
  return (
    <div className="max-w-5xl">
      <PageTitle title={`${sectionTitle} · ${t('title')}`} />
      <PageHeader title={t('title')} description={t('description')} actions={actions} />
      <SectionNav label={t('nav.label')} links={links} />
      <div className="flex flex-col gap-5">{children}</div>
    </div>
  );
}
