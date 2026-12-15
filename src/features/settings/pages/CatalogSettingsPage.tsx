import { Ruler, Tags } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { DormantSettingsCard } from '../components/DormantSettingsCard';
import { ReferenceListCard } from '../components/ReferenceListCard';
import { SettingsLayout } from '../components/SettingsLayout';

export default function CatalogSettingsPage() {
  const { t } = useTranslation('settings');
  return (
    <SettingsLayout sectionTitle={t('catalog.title')}>
      {/* Deux colonnes indépendantes : la liste des unités, longue, ne crée pas de vide sous les catégories */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2 xl:items-start">
        <div className="flex flex-col gap-5">
          <ReferenceListCard kind="categories" icon={Tags} />
          <DormantSettingsCard />
        </div>
        <ReferenceListCard kind="units" icon={Ruler} />
      </div>
    </SettingsLayout>
  );
}
