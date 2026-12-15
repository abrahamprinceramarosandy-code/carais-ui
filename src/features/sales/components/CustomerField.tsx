import { ChevronRight, CircleAlert } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { useMoney } from '@/shared/hooks/useMoney';
import { formatPhone } from '@/shared/lib/format/phone';
import { Button } from '@/shared/ui/Button';
import { SearchInput } from '@/shared/ui/SearchInput';
import { Skeleton } from '@/shared/ui/Skeleton';
import { useCustomerOptions } from '../api/queries';
import type { CustomerOption } from '../api/types';
import { QuickCustomerDialog } from './QuickCustomerDialog';

/** Ce que l'éditeur affiche du client choisi (liste ou fiche client). */
export type CustomerSummary = Pick<CustomerOption, 'id' | 'name' | 'phone' | 'city' | 'balance' | 'salesRep'>;

function initials(name: string): string {
  return name
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0] ?? '')
    .join('')
    .toUpperCase();
}

function CustomerSearch({ onPick }: { onPick: (customer: CustomerSummary) => void }) {
  const { t } = useTranslation('sales');
  const user = useCurrentUser();
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search.trim());
  const customers = useCustomerOptions(q);
  const items = customers.data?.items ?? [];

  let results;
  if (customers.isPending) {
    results = (
      <div aria-busy className="flex flex-col gap-2">
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} className="h-14 w-full rounded-control" />
        ))}
      </div>
    );
  } else if (customers.isError && !customers.data) {
    results = <p className="text-sm text-danger-fg">{t('editor.customer.error')}</p>;
  } else if (items.length === 0) {
    results = <p className="py-3 text-sm text-text-secondary">{t('editor.customer.noResults')}</p>;
  } else {
    results = (
      <ul className="flex flex-col gap-1.5">
        {items.map((customer) => (
          <li key={customer.id}>
            <button
              type="button"
              aria-label={t('editor.customer.pick', { name: customer.name })}
              onClick={() => {
                onPick(customer);
              }}
              className="flex min-h-14 w-full items-center justify-between gap-3 rounded-control border border-border px-3.5 py-2 text-left transition-colors hover:border-border-strong hover:bg-surface-alt"
            >
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate text-sm font-semibold text-text">{customer.name}</span>
                <span className="truncate text-xs text-text-secondary tabular-nums">
                  {[formatPhone(customer.phone), customer.city].filter(Boolean).join(' · ')}
                </span>
              </span>
              <ChevronRight aria-hidden className="size-4 shrink-0 text-text-secondary" strokeWidth={2} />
            </button>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <SearchInput
        label={t('editor.customer.search')}
        placeholder={t('editor.customer.searchPlaceholder')}
        value={search}
        onChange={setSearch}
      />
      <div className="max-h-72 overflow-y-auto">{results}</div>
      {/* Création sur place (le gestionnaire ne crée pas de client) */}
      {can(user.role, 'customers.edit') && (
        <p className="flex flex-wrap items-center gap-x-1 text-sm text-text-secondary">
          {t('editor.customer.createHint')}
          <button
            type="button"
            className="inline-flex min-h-11 items-center rounded-item font-semibold text-brand underline-offset-4 transition-colors hover:text-brand-dark hover:underline"
            onClick={() => {
              setCreating(true);
            }}
          >
            {t('editor.customer.createLink')}
          </button>
        </p>
      )}
      <QuickCustomerDialog open={creating} onOpenChange={setCreating} onCreated={onPick} />
    </div>
  );
}

interface CustomerFieldProps {
  customer: CustomerSummary | null;
  onChange: (customer: CustomerSummary) => void;
  error?: string;
}

/** Client du document : carte du client choisi, ou recherche à la frappe. */
export function CustomerField({ customer, onChange, error }: CustomerFieldProps) {
  const { t } = useTranslation('sales');
  const money = useMoney();
  const [searching, setSearching] = useState(customer === null);

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-semibold text-text">{t('editor.customer.label')}</span>
      {customer && !searching ? (
        <div className="flex items-center justify-between gap-3 rounded-card border border-border bg-surface-alt p-3 md:p-4">
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-info-bg text-sm font-bold text-ink"
            >
              {initials(customer.name)}
            </span>
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="truncate font-semibold text-text">{customer.name}</span>
              <span className="text-xs text-text-secondary tabular-nums">
                {[
                  customer.phone ? formatPhone(customer.phone) : null,
                  customer.city,
                  customer.balance > 0
                    ? t('editor.customer.balance', { amount: money.format(customer.balance) })
                    : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setSearching(true);
            }}
          >
            {t('editor.customer.change')}
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <CustomerSearch
            onPick={(picked) => {
              onChange(picked);
              setSearching(false);
            }}
          />
          {customer && (
            <Button
              variant="ghost"
              size="sm"
              className="self-start"
              onClick={() => {
                setSearching(false);
              }}
            >
              {t('editor.customer.cancelChange')}
            </Button>
          )}
        </div>
      )}
      {error && (
        <p role="alert" className="flex items-start gap-1.5 text-sm text-danger-fg">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={2} />
          {error}
        </p>
      )}
    </div>
  );
}
