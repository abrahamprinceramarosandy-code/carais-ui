import { LogOut } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { useLogoutAll } from '../api/mutations';

/** POST /auth/logout-all : la garde de session renvoie ensuite vers la connexion. */
export function LogoutAllCard() {
  const { t } = useTranslation('auth');
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const logoutAll = useLogoutAll();
  const [confirming, setConfirming] = useState(false);

  return (
    <Card className="flex flex-col gap-4 p-4 md:flex-row md:items-center md:justify-between md:p-6">
      <div className="flex max-w-xl flex-col gap-1">
        <h2 className="text-base font-semibold text-text">{t('profile.devices.title')}</h2>
        <p className="text-sm text-text-secondary">{t('profile.devices.description')}</p>
      </div>
      <Button
        variant="secondary"
        disabled={!online}
        onClick={() => {
          logoutAll.reset();
          setConfirming(true);
        }}
      >
        <LogOut aria-hidden className="size-4.5" strokeWidth={1.8} />
        {t('profile.devices.logoutAll')}
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t('profile.devices.confirm.title')}
        message={t('profile.devices.confirm.message')}
        confirmLabel={t('profile.devices.confirm.submit')}
        tone="danger"
        pending={logoutAll.isPending}
        error={logoutAll.error ? getErrorMessage(logoutAll.error) : null}
        onConfirm={() => {
          logoutAll.mutate();
        }}
      />
    </Card>
  );
}
