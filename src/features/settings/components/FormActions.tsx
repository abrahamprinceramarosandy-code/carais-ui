import { useTranslation } from 'react-i18next';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { Button } from '@/shared/ui/Button';

interface FormActionsProps {
  dirty: boolean;
  submitting: boolean;
  onReset: () => void;
}

/** « Annuler les modifications » + « Enregistrer », actifs seulement s'il y a quelque chose à enregistrer. */
export function FormActions({ dirty, submitting, onReset }: FormActionsProps) {
  const { t } = useTranslation('settings');
  const online = useOnlineStatus();
  return (
    <div className="flex flex-col-reverse gap-2 md:flex-row md:justify-end">
      <Button variant="secondary" onClick={onReset} disabled={!dirty || submitting}>
        {t('form.reset')}
      </Button>
      <Button type="submit" loading={submitting} disabled={!online || !dirty}>
        {t('form.save')}
      </Button>
    </div>
  );
}
