import { useQueryClient } from '@tanstack/react-query';
import { Moon } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { invalidateSummaries, QUERY_ROOTS } from '@/shared/api/query-roots';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { usePendingLock } from '@/shared/hooks/usePendingLock';
import { Alert } from '@/shared/ui/Alert';
import { Card } from '@/shared/ui/Card';
import { ErrorState } from '@/shared/ui/ErrorState';
import { SelectField } from '@/shared/ui/SelectField';
import { Skeleton } from '@/shared/ui/Skeleton';
import { notify } from '@/shared/ui/toast';
import { useUpdateCompany } from '../api/mutations';
import { useCompany } from '../api/queries';
import type { Company } from '../api/types';
import { FormActions } from './FormActions';

type DormantDays = Company['dormantDays'];

/** Seules valeurs acceptées par l'API (422 sinon). */
const DORMANT_DAYS = [30, 60, 90] as const satisfies readonly DormantDays[];

const isDormantDays = (value: number): value is DormantDays => DORMANT_DAYS.some((days) => days === value);

function DormantForm({ company }: { company: Company }) {
  const { t } = useTranslation('settings');
  const queryClient = useQueryClient();
  const getErrorMessage = useErrorMessage();
  const update = useUpdateCompany();
  // Pas de double envoi : bloqué dès le clic (isPending n'arrive qu'au tick suivant)
  const lock = usePendingLock(update.isPending);
  const [days, setDays] = useState<DormantDays>(company.dormantDays);
  const [error, setError] = useState<string | null>(null);
  const dirty = days !== company.dormantDays;

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!dirty || lock.busy) return;
        lock.lock();
        setError(null);
        update.mutate(
          { dormantDays: days },
          {
            onSuccess: () => {
              notify.success(t('form.saved'));
              // Le statut « dormant » des produits dépend de ce délai (racine « stock », sans import de la feature)
              void queryClient.invalidateQueries({ queryKey: QUERY_ROOTS.stock });
              void invalidateSummaries(queryClient);
            },
            onError: (failure) => {
              setError(getErrorMessage(failure));
            },
          },
        );
      }}
    >
      {error && <Alert tone="danger">{error}</Alert>}
      <SelectField
        label={t('catalog.dormant.label')}
        hint={t('catalog.dormant.hint')}
        options={DORMANT_DAYS.map((value) => ({
          value: String(value),
          label: t('catalog.dormant.option', { count: value }),
        }))}
        value={String(days)}
        onChange={(event) => {
          const value = Number(event.target.value);
          if (isDormantDays(value)) setDays(value);
        }}
      />
      <FormActions
        dirty={dirty}
        submitting={lock.busy}
        onReset={() => {
          setError(null);
          setDays(company.dormantDays);
        }}
      />
    </form>
  );
}

/** Délai sans vente au-delà duquel un produit en stock devient « dormant ». */
export function DormantSettingsCard() {
  const { t } = useTranslation('settings');
  const getErrorMessage = useErrorMessage();
  const company = useCompany();

  let body;
  if (company.isPending) body = <Skeleton className="h-24 w-full" />;
  else if (company.isError)
    body = (
      <ErrorState
        title={t('company.error')}
        message={getErrorMessage(company.error)}
        onRetry={() => void company.refetch()}
        retrying={company.isRefetching}
      />
    );
  // Clé : le formulaire repart de la valeur enregistrée après chaque mise à jour
  else body = <DormantForm key={company.data.dormantDays} company={company.data} />;

  return (
    <Card className="flex flex-col gap-4 p-4 md:p-6">
      <div className="flex items-start gap-3">
        <Moon aria-hidden className="mt-0.5 size-5 shrink-0 text-text-secondary" strokeWidth={1.8} />
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-semibold text-text">{t('catalog.dormant.title')}</h2>
          <p className="text-sm text-text-secondary">{t('catalog.dormant.description')}</p>
        </div>
      </div>
      {body}
    </Card>
  );
}
