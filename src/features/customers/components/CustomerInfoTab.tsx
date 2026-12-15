import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useMoney } from '@/shared/hooks/useMoney';
import { cn } from '@/shared/lib/cn';
import { formatDate } from '@/shared/lib/format/date';
import { formatPhone, phoneHref } from '@/shared/lib/format/phone';
import type { CustomerDetail } from '../api/types';

function Item({ label, children, wide = false }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={cn('flex flex-col gap-1', wide && 'md:col-span-2')}>
      <dt className="text-xs font-medium text-text-secondary">{label}</dt>
      <dd className="text-md text-text">{children}</dd>
    </div>
  );
}

const LINK = 'font-medium text-brand underline-offset-4 hover:text-brand-dark hover:underline';

export function CustomerInfoTab({ customer }: { customer: CustomerDetail }) {
  const { t } = useTranslation('customers');
  const money = useMoney();
  const empty = <span className="text-text-secondary">{t('detail.info.empty')}</span>;
  const text = (value: string | null | undefined) => (value != null && value !== '' ? value : empty);

  return (
    <dl className="grid gap-x-8 gap-y-5 p-4 md:grid-cols-2 md:p-6">
      <Item label={t('detail.info.phone')}>
        <a href={phoneHref(customer.phone)} className={cn(LINK, 'tabular-nums')}>
          {formatPhone(customer.phone)}
        </a>
      </Item>
      <Item label={t('detail.info.email')}>
        {customer.email ? (
          <a href={`mailto:${customer.email}`} className={LINK}>
            {customer.email}
          </a>
        ) : (
          empty
        )}
      </Item>
      <Item label={t('detail.info.address')}>{text(customer.address)}</Item>
      <Item label={t('detail.info.city')}>{text(customer.city)}</Item>
      <Item label={t('detail.info.nif')}>{text(customer.nif)}</Item>
      <Item label={t('detail.info.stat')}>{text(customer.stat)}</Item>
      <Item label={t('detail.info.salesRep')}>{text(customer.salesRep?.fullName)}</Item>
      <Item label={t('detail.info.paymentTerm')}>{text(customer.paymentTerm?.label)}</Item>
      <Item label={t('detail.info.creditLimit')}>
        {customer.creditLimit != null ? (
          <span className="tabular-nums">{money.format(customer.creditLimit)}</span>
        ) : (
          t('detail.noCreditLimit')
        )}
      </Item>
      <Item label={t('detail.info.createdAt')}>{formatDate(customer.createdAt)}</Item>
      <Item label={t('detail.info.notes')} wide>
        {customer.notes ? <span className="whitespace-pre-line">{customer.notes}</span> : empty}
      </Item>
    </dl>
  );
}
