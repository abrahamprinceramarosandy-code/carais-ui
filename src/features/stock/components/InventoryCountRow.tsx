import { Check, CircleAlert } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { formatQuantity, formatQuantityWithUnit } from '@/shared/lib/format/quantity';
import { parseQuantityInput, quantityInputMode } from '@/shared/lib/quantity-input';
import { Spinner } from '@/shared/ui/Spinner';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import type { InventoryLine } from '../api/types';
import { differenceBadge, lineDifference } from '../lib/inventory';

/** Repère les champs de comptage pour passer au suivant avec Entrée. */
const COUNT_INPUT_ATTRIBUTE = 'data-count-input';

function focusNextCountInput(current: HTMLInputElement) {
  const inputs = [...document.querySelectorAll<HTMLInputElement>(`input[${COUNT_INPUT_ATTRIBUTE}]`)];
  const next = inputs[inputs.indexOf(current) + 1];
  if (next) {
    next.focus();
    next.select();
  } else {
    current.blur();
  }
}

/**
 * Quantité signée (« −3 Sac ») pour rester lisible sans la couleur ;
 * « Manque » / « Surplus » est lu par les lecteurs d'écran.
 */
export function DifferenceBadge({ difference, unit }: { difference: number | null; unit: string }) {
  const { t } = useTranslation();
  if (difference === null) return <span className="text-text-secondary">—</span>;
  if (difference === 0) return <StatusBadge status="countExact" />;
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center rounded-pill px-2 text-xs font-semibold whitespace-nowrap tabular-nums',
        difference < 0 ? 'bg-danger-bg text-danger-fg' : 'bg-info-bg text-info-fg',
      )}
    >
      <span className="sr-only">{`${t(`statuses.${differenceBadge(difference)}`)} : `}</span>
      {formatQuantityWithUnit(difference, unit, { signed: true })}
    </span>
  );
}

interface InventoryCountRowProps {
  line: InventoryLine;
  /** Consultation (inventaire clos ou rôle qui ne compte pas) : quantités en texte, sans champ. */
  readOnly: boolean;
  /** Saisie possible (faux aussi hors connexion : le champ reste visible mais désactivé). */
  editable: boolean;
  saving: boolean;
  error?: string;
  onCommit: (line: InventoryLine, value: number | null) => void;
}

/** Enregistre à la sortie du champ ou avec Entrée. */
export function InventoryCountRow({
  line,
  readOnly,
  editable,
  saving,
  error,
  onCommit,
}: InventoryCountRowProps) {
  const { t } = useTranslation('stock');
  const { t: tc } = useTranslation();
  const value = line.countedQuantity ?? null;
  const [text, setText] = useState(value === null ? '' : formatQuantity(value));
  const [synced, setSynced] = useState(value);
  const [invalid, setInvalid] = useState<'format' | 'decimals' | null>(null);
  // Valeur changée côté serveur (réponse de l'API) : le champ suit
  if (value !== synced) {
    setSynced(value);
    setText(value === null ? '' : formatQuantity(value));
  }

  const difference = lineDifference(line);
  const counted = value !== null;
  const commit = () => {
    // Unité entière (pièce, sac) : la virgule est refusée ici, comme par l'API
    const parsed = parseQuantityInput(text, line.allowDecimals);
    if (!parsed.ok) {
      setInvalid(parsed.reason);
      return;
    }
    setInvalid(null);
    if (parsed.value !== value) onCommit(line, parsed.value);
  };
  const message =
    invalid === 'decimals'
      ? tc('quantity.integerOnly', { unit: line.unit })
      : invalid === 'format'
        ? t('validation.quantityInvalid')
        : error;

  return (
    <li className="grid grid-cols-12 items-center gap-x-3 gap-y-2 px-4 py-3 md:px-5">
      <div className="col-span-12 flex min-w-0 flex-col gap-0.5 md:col-span-5">
        <span className="truncate font-semibold text-text">{line.name}</span>
        <span className="text-xs text-text-secondary tabular-nums">
          {line.reference}
          <span className="md:hidden">
            {' · '}
            {t('inventory.detail.columns.theoreticalInline', {
              quantity: formatQuantityWithUnit(line.theoreticalQuantity, line.unit),
            })}
          </span>
        </span>
      </div>
      <div className="hidden text-right text-sm text-text-secondary tabular-nums md:col-span-2 md:block">
        {formatQuantityWithUnit(line.theoreticalQuantity, line.unit)}
      </div>
      <div className="col-span-7 md:col-span-3 md:pl-3">
        {readOnly ? (
          <p className="text-md font-semibold text-text tabular-nums">
            <span className="sr-only">{`${t('inventory.detail.columns.counted')} : `}</span>
            {value === null ? (
              <span className="text-sm font-normal text-text-secondary">
                {t('inventory.detail.notCounted')}
              </span>
            ) : (
              formatQuantityWithUnit(value, line.unit)
            )}
          </p>
        ) : (
          <div
            className={cn(
              'flex h-11 items-center rounded-control border bg-surface transition-colors focus-within:ring-3',
              message
                ? 'border-danger focus-within:ring-danger/15'
                : counted
                  ? 'border-ink/40 focus-within:border-ink focus-within:ring-ink/12'
                  : 'border-dashed border-border-strong focus-within:border-ink focus-within:ring-ink/12',
              !editable && 'bg-surface-alt',
            )}
          >
            <input
              {...{ [COUNT_INPUT_ATTRIBUTE]: '' }}
              type="text"
              inputMode={quantityInputMode(line.allowDecimals)}
              autoComplete="off"
              aria-label={t('inventory.detail.countLabel', { name: line.name })}
              aria-invalid={message ? true : undefined}
              placeholder={t('inventory.detail.toCount')}
              disabled={!editable}
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                setInvalid(null);
              }}
              onBlur={commit}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  commit();
                  focusNextCountInput(event.currentTarget);
                }
              }}
              className="h-full w-full min-w-0 flex-1 rounded-control bg-transparent px-3 text-md font-semibold text-text tabular-nums placeholder:font-normal placeholder:text-text-disabled focus:outline-none focus-visible:outline-none disabled:cursor-not-allowed"
            />
            <span className="pr-3 text-sm text-text-secondary">{line.unit}</span>
          </div>
        )}
      </div>
      <div className="col-span-5 flex items-center justify-end gap-2 md:col-span-2 md:justify-start">
        {saving ? (
          <span className="flex items-center gap-1.5 text-xs text-text-secondary" role="status">
            <Spinner className="size-4" />
            <span className="sr-only md:not-sr-only">{t('inventory.detail.saving')}</span>
          </span>
        ) : (
          <DifferenceBadge difference={difference} unit={line.unit} />
        )}
        {!readOnly && !saving && line.countedAt && !message && (
          <Check aria-label={t('inventory.detail.saved')} className="size-4 text-success" strokeWidth={2.5} />
        )}
      </div>
      {message && (
        <p className="col-span-12 flex items-start gap-1.5 text-sm text-danger-fg">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={2} />
          {message}
        </p>
      )}
    </li>
  );
}
