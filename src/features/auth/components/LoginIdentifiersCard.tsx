import { Mail, Phone } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { AuthUser } from '@/shared/auth/types';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { formatPhone } from '@/shared/lib/format/phone';
import { Button } from '@/shared/ui/Button';
import { FormSection } from '@/shared/ui/FormSection';
import type { ContactField } from '../schemas/auth-schemas';
import { ContactChangeDialog } from './ContactChangeDialog';

/** Téléphone et e-mail de connexion : chacun se change avec un code envoyé sur la nouvelle valeur. */
export function LoginIdentifiersCard({ user }: { user: AuthUser }) {
  const { t } = useTranslation('auth');
  const online = useOnlineStatus();
  const [editing, setEditing] = useState<ContactField | null>(null);

  const rows = [
    {
      field: 'phone' as const,
      icon: Phone,
      label: t('profile.account.phone'),
      value: user.phone ? formatPhone(user.phone) : null,
      action: user.phone ? t('profile.identifiers.changePhone') : t('profile.identifiers.addPhone'),
    },
    {
      field: 'email' as const,
      icon: Mail,
      label: t('profile.account.email'),
      value: user.email ?? null,
      action: user.email ? t('profile.identifiers.changeEmail') : t('profile.identifiers.addEmail'),
    },
  ];

  return (
    <FormSection title={t('profile.identifiers.title')} description={t('profile.identifiers.description')}>
      <ul className="flex flex-col divide-y divide-border-subtle md:col-span-2">
        {rows.map(({ field, icon: Icon, label, value, action }) => (
          <li key={field} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
            <div className="flex min-w-0 items-center gap-3">
              <Icon aria-hidden className="size-5 shrink-0 text-text-secondary" strokeWidth={1.8} />
              <div className="flex min-w-0 flex-col">
                <span className="text-sm text-text-secondary">{label}</span>
                <span className="truncate font-medium text-text tabular-nums">
                  {value ?? (
                    <span className="font-normal text-text-secondary">{t('profile.identifiers.none')}</span>
                  )}
                </span>
              </div>
            </div>
            <Button
              variant="secondary"
              size="sm"
              aria-label={action}
              disabled={!online}
              onClick={() => {
                setEditing(field);
              }}
            >
              {value ? t('profile.identifiers.edit') : t('profile.identifiers.add')}
            </Button>
          </li>
        ))}
      </ul>
      <ContactChangeDialog
        field={editing}
        hasValue={editing === 'phone' ? Boolean(user.phone) : Boolean(user.email)}
        onClose={() => {
          setEditing(null);
        }}
      />
    </FormSection>
  );
}
