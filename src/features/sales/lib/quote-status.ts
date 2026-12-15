import type { QuoteStatus } from '../api/types';

export { ORDER_BADGE, quoteBadge } from '@/shared/ui/status/sales-status';

export interface QuoteActions {
  edit: boolean;
  send: boolean;
  accept: boolean;
  refuse: boolean;
  cancel: boolean;
  convert: boolean;
  duplicate: boolean;
}

/** Transitions acceptées par l'API. */
export function quoteActions(status: QuoteStatus): QuoteActions {
  return {
    edit: status === 'DRAFT',
    send: status === 'DRAFT',
    accept: status === 'DRAFT' || status === 'SENT',
    refuse: status === 'SENT',
    cancel: status === 'DRAFT' || status === 'SENT' || status === 'ACCEPTED',
    convert: status === 'SENT' || status === 'ACCEPTED',
    duplicate: true,
  };
}

/** Action principale (bouton orange) : l'étape suivante du devis. */
export type QuotePrimaryAction = 'send' | 'accept' | 'convert' | null;

export function quotePrimaryAction(status: QuoteStatus): QuotePrimaryAction {
  switch (status) {
    case 'DRAFT':
      return 'send';
    case 'SENT':
      return 'accept';
    case 'ACCEPTED':
      return 'convert';
    default:
      return null;
  }
}
