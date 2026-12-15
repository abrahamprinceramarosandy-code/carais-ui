import { PackageX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { EmptyState } from '@/shared/ui/EmptyState';
import { PageTitle } from '@/shared/ui/PageTitle';

export function ProductNotFound() {
  const { t } = useTranslation('stock');
  return (
    <>
      <PageTitle title={t('detail.notFound.title')} />
      <EmptyState
        icon={PackageX}
        title={t('detail.notFound.title')}
        description={t('detail.notFound.description')}
        action={
          <ButtonLink to="/stock" variant="secondary">
            {t('detail.notFound.back')}
          </ButtonLink>
        }
      />
    </>
  );
}
