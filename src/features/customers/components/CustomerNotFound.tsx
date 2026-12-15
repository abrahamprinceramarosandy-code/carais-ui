import { UserX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { EmptyState } from '@/shared/ui/EmptyState';
import { PageTitle } from '@/shared/ui/PageTitle';

export function CustomerNotFound() {
  const { t } = useTranslation('customers');
  return (
    <>
      <PageTitle title={t('detail.notFound.title')} />
      <EmptyState
        icon={UserX}
        title={t('detail.notFound.title')}
        description={t('detail.notFound.description')}
        action={
          <ButtonLink to="/clients" variant="secondary">
            {t('detail.notFound.back')}
          </ButtonLink>
        }
      />
    </>
  );
}
