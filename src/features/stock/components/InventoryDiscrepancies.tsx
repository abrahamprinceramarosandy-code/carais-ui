import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/Button';
import { SelectField } from '@/shared/ui/SelectField';
import { Spinner } from '@/shared/ui/Spinner';
import { TextField } from '@/shared/ui/TextField';
import type { InventoryLine } from '../api/types';
import { isMissingReason, lineDifference } from '../lib/inventory';
import { DifferenceBadge } from './InventoryCountRow';

const PRESETS = ['damaged', 'loss', 'receipt', 'delivery', 'entryError'] as const;
const OTHER = 'other';

interface ReasonPickerProps {
  line: InventoryLine;
  editable: boolean;
  saving: boolean;
  onSave: (reason: string) => void;
}

/** Motifs fréquents (enregistrés dès le choix) ou motif libre. */
function ReasonPicker({ line, editable, saving, onSave }: ReasonPickerProps) {
  const { t } = useTranslation('stock');
  const presetLabels = PRESETS.map((preset) => t(`inventory.detail.reasons.${preset}`));
  const current = line.reason ?? '';
  const initialChoice = current === '' ? '' : presetLabels.includes(current) ? current : OTHER;
  const [choice, setChoice] = useState(initialChoice);
  const [other, setOther] = useState(initialChoice === OTHER ? current : '');

  const options = [
    ...presetLabels.map((label) => ({ value: label, label })),
    { value: OTHER, label: t('inventory.detail.reasons.other') },
  ];

  return (
    <div className="flex flex-col gap-2">
      <SelectField
        label={t('inventory.detail.discrepancies.reason')}
        placeholder={t('inventory.detail.discrepancies.reasonPlaceholder')}
        options={options}
        value={choice}
        disabled={!editable || saving}
        onChange={(event) => {
          const next = event.target.value;
          setChoice(next);
          if (next !== '' && next !== OTHER) onSave(next);
        }}
      />
      {choice === OTHER && (
        <form
          className="flex flex-col gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (other.trim()) onSave(other.trim());
          }}
        >
          <TextField
            label={t('inventory.detail.discrepancies.otherPlaceholder')}
            compact
            value={other}
            disabled={!editable || saving}
            onChange={(event) => {
              setOther(event.target.value);
            }}
          />
          <Button
            type="submit"
            variant="secondary"
            size="sm"
            className="self-start"
            loading={saving}
            disabled={!editable || other.trim() === '' || other.trim() === current}
          >
            {t('inventory.detail.discrepancies.save')}
          </Button>
        </form>
      )}
    </div>
  );
}

interface InventoryDiscrepanciesProps {
  lines: readonly InventoryLine[];
  /** Consultation : motif affiché en texte, sans liste de choix. */
  readOnly: boolean;
  editable: boolean;
  savingIds: ReadonlySet<string>;
  errors: Readonly<Record<string, string>>;
  onReason: (line: InventoryLine, reason: string) => void;
}

export function InventoryDiscrepancies({
  lines,
  readOnly,
  editable,
  savingIds,
  errors,
  onReason,
}: InventoryDiscrepanciesProps) {
  const { t } = useTranslation('stock');
  const withDifference = lines.filter((line) => {
    const difference = lineDifference(line);
    return difference !== null && difference !== 0;
  });

  if (withDifference.length === 0) {
    return (
      <p className="text-sm text-text-secondary">
        {t(readOnly ? 'inventory.detail.discrepancies.emptyClosed' : 'inventory.detail.discrepancies.empty')}
      </p>
    );
  }

  return (
    <ul className="flex flex-col divide-y divide-border-subtle">
      {withDifference.map((line) => {
        const waiting = !readOnly && isMissingReason(line);
        return (
          <li key={line.id} className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0">
            <div className="flex items-start justify-between gap-3">
              <span className="min-w-0 font-semibold text-text">{line.name}</span>
              <span className="flex shrink-0 items-center gap-2">
                {savingIds.has(line.id) && <Spinner className="size-4 text-text-secondary" />}
                <DifferenceBadge difference={lineDifference(line)} unit={line.unit} />
              </span>
            </div>
            {waiting && (
              <p className="text-sm font-medium text-warning-fg">
                {t('inventory.detail.discrepancies.missingReason')}
              </p>
            )}
            {readOnly ? (
              <p className="text-sm text-text-secondary">
                <span className="font-medium text-text">{`${t('inventory.detail.discrepancies.reason')} : `}</span>
                {line.reason ?? t('inventory.detail.discrepancies.noReason')}
              </p>
            ) : (
              <ReasonPicker
                // Réinitialisé sur le motif renvoyé par l'API après chaque enregistrement
                key={`${line.id}:${line.reason ?? ''}`}
                line={line}
                editable={editable}
                saving={savingIds.has(line.id)}
                onSave={(reason) => {
                  onReason(line, reason);
                }}
              />
            )}
            {errors[line.id] && <p className="text-sm text-danger-fg">{errors[line.id]}</p>}
          </li>
        );
      })}
    </ul>
  );
}
