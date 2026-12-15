import { CalendarClock, CircleCheck, CircleOff, Pencil, Plus, Star } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { type RowAction, RowActions } from '@/shared/ui/RowActions';
import { Skeleton } from '@/shared/ui/Skeleton';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { notify } from '@/shared/ui/toast';
import { useUpdatePaymentTerm } from '../api/mutations';
import { useAllPaymentTerms } from '../api/queries';
import type { PaymentTerm } from '../api/types';
import { PaymentTermDialog } from '../components/PaymentTermDialog';
import { SettingsLayout } from '../components/SettingsLayout';
import { usePaymentTermRuleLabel } from '../hooks/usePaymentTermRuleLabel';
import { sortPaymentTerms } from '../lib/payment-term';

export default function PaymentTermsSettingsPage() {
  const { t } = useTranslation('settings');
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const ruleLabel = usePaymentTermRuleLabel();
  const terms = useAllPaymentTerms();
  const update = useUpdatePaymentTerm();
  const [dialog, setDialog] = useState<{ open: boolean; term: PaymentTerm | null }>({
    open: false,
    term: null,
  });

  const patch = (
    term: PaymentTerm,
    changes: Partial<Pick<PaymentTerm, 'isDefault' | 'isActive'>>,
    message: string,
  ) => {
    update.mutate(
      {
        id: term.id,
        body: changes,
      },
      {
        onSuccess: () => {
          notify.success(message);
        },
        onError: (error) => {
          notify.error(getErrorMessage(error));
        },
      },
    );
  };

  const openDialog = (term: PaymentTerm | null) => {
    setDialog({ open: true, term });
  };

  const actionsFor = (term: PaymentTerm): RowAction[] => {
    const busy = !online || update.isPending;
    const list: RowAction[] = [
      {
        id: 'edit',
        label: t('paymentTerms.actions.edit'),
        icon: Pencil,
        disabled: !online,
        onSelect: () => {
          openDialog(term);
        },
      },
    ];
    if (term.isActive && !term.isDefault) {
      list.push(
        {
          id: 'default',
          label: t('paymentTerms.actions.makeDefault'),
          icon: Star,
          disabled: busy,
          onSelect: () => {
            patch(term, { isDefault: true }, t('paymentTerms.madeDefault', { label: term.label }));
          },
        },
        {
          id: 'deactivate',
          label: t('paymentTerms.actions.deactivate'),
          icon: CircleOff,
          danger: true,
          disabled: busy,
          onSelect: () => {
            patch(term, { isActive: false }, t('paymentTerms.deactivated', { label: term.label }));
          },
        },
      );
    }
    if (!term.isActive) {
      list.push({
        id: 'reactivate',
        label: t('paymentTerms.actions.reactivate'),
        icon: CircleCheck,
        disabled: busy,
        onSelect: () => {
          patch(term, { isActive: true }, t('paymentTerms.reactivated', { label: term.label }));
        },
      });
    }
    return list;
  };

  const addButton = (
    <Button
      disabled={!online}
      onClick={() => {
        openDialog(null);
      }}
    >
      <Plus aria-hidden className="size-4.5" strokeWidth={2} />
      {t('paymentTerms.add')}
    </Button>
  );

  let body;
  if (terms.isPending) {
    body = (
      <div aria-busy className="flex flex-col gap-3 p-4 md:p-6">
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} className="h-12 w-full" />
        ))}
      </div>
    );
  } else if (terms.isError) {
    body = (
      <ErrorState
        title={t('paymentTerms.error')}
        message={getErrorMessage(terms.error)}
        onRetry={() => void terms.refetch()}
        retrying={terms.isRefetching}
      />
    );
  } else if (terms.data.length === 0) {
    body = (
      <EmptyState
        icon={CalendarClock}
        title={t('paymentTerms.empty.title')}
        description={t('paymentTerms.empty.description')}
      />
    );
  } else {
    body = (
      <ul
        aria-label={t('paymentTerms.caption')}
        className="divide-y divide-border-subtle border-t border-border-subtle"
      >
        {sortPaymentTerms(terms.data).map((term) => (
          <li key={term.id} className="flex items-center justify-between gap-4 px-4 py-3 md:px-6">
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-text">{term.label}</span>
                {term.isDefault && <StatusBadge status="termDefault" />}
                {!term.isActive && <StatusBadge status="termInactive" />}
              </div>
              <span className="text-sm text-text-secondary">{ruleLabel(term)}</span>
            </div>
            <RowActions
              label={t('paymentTerms.actionsLabel', { label: term.label })}
              actions={actionsFor(term)}
            />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <SettingsLayout sectionTitle={t('paymentTerms.title')} actions={addButton}>
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-1 p-4 md:px-6 md:pt-6">
          <h2 className="text-base font-semibold text-text">{t('paymentTerms.title')}</h2>
          <p className="text-sm text-text-secondary">{t('paymentTerms.description')}</p>
        </div>
        {body}
      </Card>
      <PaymentTermDialog
        open={dialog.open}
        term={dialog.term}
        onOpenChange={(open) => {
          setDialog((current) => ({ ...current, open }));
        }}
      />
    </SettingsLayout>
  );
}
