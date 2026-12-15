import { useTranslation } from 'react-i18next';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { Card } from '@/shared/ui/Card';
import { ErrorState } from '@/shared/ui/ErrorState';
import { FormSkeleton } from '@/shared/ui/FormSkeleton';
import { useCompany } from '../api/queries';
import { CompanyForm } from '../components/CompanyForm';
import { SettingsLayout } from '../components/SettingsLayout';

export default function CompanySettingsPage() {
  const { t } = useTranslation('settings');
  const getErrorMessage = useErrorMessage();
  const company = useCompany();

  return (
    <SettingsLayout sectionTitle={t('company.title')}>
      {company.isPending ? (
        <FormSkeleton />
      ) : company.isError ? (
        <Card>
          <ErrorState
            title={t('company.error')}
            message={getErrorMessage(company.error)}
            onRetry={() => void company.refetch()}
            retrying={company.isRefetching}
          />
        </Card>
      ) : (
        <CompanyForm company={company.data} />
      )}
    </SettingsLayout>
  );
}
