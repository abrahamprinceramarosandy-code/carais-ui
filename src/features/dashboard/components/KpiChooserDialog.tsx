import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/shared/auth/session';
import { vatContext } from '@/shared/lib/vat-context';
import { Button } from '@/shared/ui/Button';
import { Checkbox } from '@/shared/ui/Checkbox';
import { Modal } from '@/shared/ui/Modal';
import { isKpiVisible, KPI_GROUP, KPI_GROUPS, type KpiChoices, type KpiId } from '../lib/kpi-cards';

interface KpiChooserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Cartes proposées au rôle, dans l'ordre de l'écran. */
  available: readonly KpiId[];
  choices: KpiChoices;
  onToggle: (id: KpiId, visible: boolean) => void;
  onReset: () => void;
}

/**
 * Cases à cocher par section (ventes, stock, achats) : l'accueil se met à jour à chaque case. Seules les cartes que le
 * rôle peut voir sont proposées.
 */
export function KpiChooserDialog({
  open,
  onOpenChange,
  available,
  choices,
  onToggle,
  onReset,
}: KpiChooserDialogProps) {
  const { t } = useTranslation('dashboard');
  const { company } = useCurrentUser();
  const context = vatContext(company.vatSubject);
  const groups = KPI_GROUPS.map((group) => ({
    group,
    ids: available.filter((id) => KPI_GROUP[id] === group),
  })).filter(({ ids }) => ids.length > 0);

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={t('kpiChooser.title')}
      description={t('kpiChooser.description')}
    >
      <div className="flex flex-col gap-5">
        {groups.map(({ group, ids }) => (
          <fieldset key={group}>
            <legend className="mb-1 text-sm font-semibold text-text">
              {t(`kpiChooser.groups.${group}`)}
            </legend>
            {/* Deux colonnes dès la tablette : la liste tient sans défiler */}
            <div className="grid gap-x-4 md:grid-cols-2">
              {ids.map((id) => (
                <Checkbox
                  key={id}
                  label={t(`kpiChooser.names.${id}`, { context })}
                  checked={isKpiVisible(id, choices)}
                  onChange={(event) => {
                    onToggle(id, event.target.checked);
                  }}
                />
              ))}
            </div>
          </fieldset>
        ))}
        <div className="flex flex-col-reverse gap-2 border-t border-border-subtle pt-4 md:flex-row md:justify-between">
          <Button variant="ghost" onClick={onReset}>
            {t('kpiChooser.reset')}
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              onOpenChange(false);
            }}
          >
            {t('kpiChooser.done')}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
