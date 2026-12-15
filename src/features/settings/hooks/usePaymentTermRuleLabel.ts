import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { PaymentTerm } from '../api/types';
import { paymentTermRule } from '../lib/payment-term';

/** « Le client paie sous 30 jours » : libellé de l'échéance d'une condition. */
export function usePaymentTermRuleLabel() {
  const { t } = useTranslation('settings');
  return useCallback(
    (term: Pick<PaymentTerm, 'days' | 'endOfMonth'>): string => {
      const rule = paymentTermRule(term);
      switch (rule.kind) {
        case 'immediate':
          return t('paymentTerms.rule.immediate');
        case 'endOfMonth':
          return t('paymentTerms.rule.endOfMonth');
        case 'days':
          return t('paymentTerms.rule.days', { count: rule.days });
        case 'daysEndOfMonth':
          return t('paymentTerms.rule.daysEndOfMonth', { count: rule.days });
      }
    },
    [t],
  );
}
