import { useTranslation } from 'react-i18next';
import { FilterChip } from '@/shared/ui/FilterChip';
import { TextField } from '@/shared/ui/TextField';
import { type Period, PERIODS, type PeriodState } from '../lib/period';

interface PeriodPickerProps {
  state: PeriodState;
  onChange: (state: PeriodState) => void;
}

/**
 * Sélecteur de période du cahier (§6.8) en pastilles (actif = bleu nuit) ; « Personnalisée » ouvre deux dates.
 * Une période personnalisée incomplète affiche le mois en cours.
 */
export function PeriodPicker({ state, onChange }: PeriodPickerProps) {
  const { t } = useTranslation('dashboard');
  const select = (period: Period) => {
    onChange({
      period,
      from: period === 'custom' ? state.from : '',
      to: period === 'custom' ? state.to : '',
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label={t('period.label')} className="flex flex-wrap gap-2">
        {PERIODS.map((period) => (
          <FilterChip
            key={period}
            className="h-11"
            active={state.period === period}
            onClick={() => {
              select(period);
            }}
          >
            {t(`period.${period}`)}
          </FilterChip>
        ))}
      </div>
      {state.period === 'custom' && (
        <div className="flex flex-col gap-2">
          <div className="grid max-w-md grid-cols-2 gap-3">
            <TextField
              label={t('period.from')}
              type="date"
              compact
              value={state.from}
              max={state.to || undefined}
              onChange={(event) => {
                onChange({ ...state, from: event.target.value });
              }}
            />
            <TextField
              label={t('period.to')}
              type="date"
              compact
              value={state.to}
              min={state.from || undefined}
              onChange={(event) => {
                onChange({ ...state, to: event.target.value });
              }}
            />
          </div>
          {!(state.from && state.to) && (
            <p className="text-sm text-text-secondary">{t('period.customHint')}</p>
          )}
        </div>
      )}
    </div>
  );
}
