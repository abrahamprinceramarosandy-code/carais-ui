import { useTranslation } from 'react-i18next';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { Card } from '@/shared/ui/Card';
import { ErrorState } from '@/shared/ui/ErrorState';
import { FormSkeleton } from '@/shared/ui/FormSkeleton';
import { useCompany } from '../api/queries';
import { InvoicingForm } from '../components/InvoicingForm';
import { SequencesCard } from '../components/SequencesCard';
import { SettingsLayout } from '../components/SettingsLayout';

export default function InvoicingSettingsPage() {
  const { t } = useTranslation('settings');
  const getErrorMessage = useErrorMessage();
  const company = useCompany();

  return (
    <SettingsLayout sectionTitle={t('invoicing.title')}>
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
        <InvoicingForm company={company.data} />
      )}
      <SequencesCard />
    </SettingsLayout>
  );
}
