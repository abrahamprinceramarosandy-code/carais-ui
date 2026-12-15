import { ClipboardX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { EmptyState } from '@/shared/ui/EmptyState';
import { PageTitle } from '@/shared/ui/PageTitle';

export function InventoryNotFound() {
  const { t } = useTranslation('stock');
  return (
    <>
      <PageTitle title={t('inventory.detail.notFound.title')} />
      <EmptyState
        icon={ClipboardX}
        title={t('inventory.detail.notFound.title')}
        description={t('inventory.detail.notFound.description')}
        action={
          <ButtonLink to="/stock/inventaires" variant="secondary">
            {t('inventory.detail.notFound.back')}
          </ButtonLink>
        }
      />
    </>
  );
}
