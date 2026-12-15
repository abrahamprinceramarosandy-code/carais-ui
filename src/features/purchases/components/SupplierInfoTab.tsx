import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { formatPhone, phoneHref } from '@/shared/lib/format/phone';
import type { SupplierDetail } from '../api/types';

function Item({ label, children, wide = false }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={cn('flex flex-col gap-1', wide && 'md:col-span-2')}>
      <dt className="text-xs font-medium text-text-secondary">{label}</dt>
      <dd className="text-md text-text">{children}</dd>
    </div>
  );
}

const LINK = 'font-medium text-brand underline-offset-4 hover:text-brand-dark hover:underline';

export function SupplierInfoTab({ supplier }: { supplier: SupplierDetail }) {
  const { t } = useTranslation('purchases');
  const empty = <span className="text-text-secondary">{t('suppliers.detail.info.none')}</span>;
  const text = (value: string | null | undefined) => (value != null && value !== '' ? value : empty);

  return (
    <dl className="grid gap-x-8 gap-y-5 p-4 md:grid-cols-2 md:p-6">
      <Item label={t('suppliers.detail.info.phone')}>
        {supplier.phone ? (
          <a href={phoneHref(supplier.phone)} className={cn(LINK, 'tabular-nums')}>
            {formatPhone(supplier.phone)}
          </a>
        ) : (
          empty
        )}
      </Item>
      <Item label={t('suppliers.detail.info.email')}>
        {supplier.email ? (
          <a href={`mailto:${supplier.email}`} className={LINK}>
            {supplier.email}
          </a>
        ) : (
          empty
        )}
      </Item>
      <Item label={t('suppliers.detail.info.address')}>
        {text([supplier.address, supplier.city].filter(Boolean).join(', '))}
      </Item>
      <Item label={t('suppliers.detail.info.paymentTerm')}>{text(supplier.paymentTerm?.label)}</Item>
      <Item label={t('suppliers.detail.info.nif')}>{text(supplier.nif)}</Item>
      <Item label={t('suppliers.detail.info.stat')}>{text(supplier.stat)}</Item>
      <Item label={t('suppliers.detail.info.notes')} wide>
        {supplier.notes ? <span className="whitespace-pre-line">{supplier.notes}</span> : empty}
      </Item>
    </dl>
  );
}
