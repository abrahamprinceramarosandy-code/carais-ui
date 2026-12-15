import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Minus, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { applyFieldErrors } from '@/shared/api/form-errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { cn } from '@/shared/lib/cn';
import { formatQuantity } from '@/shared/lib/format/quantity';
import { addQuantities, parseQuantityInput, quantityInputMode } from '@/shared/lib/quantity-input';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { FilterChip } from '@/shared/ui/FilterChip';
import { Modal } from '@/shared/ui/Modal';
import { TextareaField } from '@/shared/ui/TextareaField';
import { TextField } from '@/shared/ui/TextField';
import { notify } from '@/shared/ui/toast';
import { useAdjustStock } from '../api/mutations';
import type { Product } from '../api/types';
import {
  ADJUSTMENT_DIRECTIONS,
  type AdjustmentFormInput,
  type AdjustmentFormOutput,
  createAdjustmentSchema,
} from '../schemas/adjustment-schema';
import { ProductPicker } from './ProductPicker';

export interface AdjustableProduct {
  id: string;
  name: string;
  unit: string;
  /** Unité entière (pièce, sac) : pas de virgule dans la quantité. */
  allowDecimals: boolean;
  stockQuantity: number;
}

const PRESETS = ['breakage', 'loss', 'gift', 'correction', 'expired'] as const;
const DIRECTION_ICONS = { add: Plus, remove: Minus } as const;

function AdjustForm({ product, onDone }: { product: AdjustableProduct; onDone: () => void }) {
  const { t } = useTranslation('stock');
  const { t: tc } = useTranslation();
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const adjust = useAdjustStock();
  const schema = useMemo(() => createAdjustmentSchema(t, tc, product), [t, tc, product]);
  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AdjustmentFormInput, unknown, AdjustmentFormOutput>({
    resolver: zodResolver(schema),
    defaultValues: { direction: 'remove', quantity: '', reason: '' },
  });
  const [direction, quantityText, reason] = useWatch({ control, name: ['direction', 'quantity', 'reason'] });

  // Aperçu pendant la saisie ; le stock affiché ensuite est celui renvoyé par l'API
  const parsed = parseQuantityInput(quantityText, product.allowDecimals);
  const preview =
    parsed.ok && parsed.value
      ? addQuantities(product.stockQuantity, direction === 'remove' ? -parsed.value : parsed.value)
      : null;

  const [formError, setFormError] = useState<string | null>(null);

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await adjust.mutateAsync({ productId: product.id, quantity: values.quantity, reason: values.reason });
      notify.success(t('adjust.saved'));
      onDone();
    } catch (error) {
      setFormError(applyFieldErrors(error, setError, ['quantity', 'reason']) ? null : getErrorMessage(error));
    }
  });

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-5">
      {formError && <Alert tone="danger">{formError}</Alert>}

      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-semibold text-text">{t('adjust.direction')}</legend>
        <div className="grid grid-cols-2 gap-2">
          {ADJUSTMENT_DIRECTIONS.map((option) => {
            const Icon = DIRECTION_ICONS[option];
            return (
              <label
                key={option}
                className={cn(
                  'flex h-11 cursor-pointer items-center justify-center gap-2 rounded-control border text-sm font-medium transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink',
                  direction === option
                    ? 'border-ink bg-info-bg text-ink'
                    : 'border-border-strong bg-surface text-text-secondary hover:border-text-disabled',
                )}
              >
                <input type="radio" value={option} className="sr-only" {...register('direction')} />
                <Icon aria-hidden className="size-4.5" strokeWidth={2} />
                {t(`adjust.${option}`)}
              </label>
            );
          })}
        </div>
      </fieldset>

      <TextField
        label={t('adjust.quantity')}
        inputMode={quantityInputMode(product.allowDecimals)}
        autoComplete="off"
        inputClassName="text-right font-semibold tabular-nums"
        endAdornment={
          <span className="pr-3.5 text-sm font-semibold text-text-secondary">{product.unit}</span>
        }
        hint={
          preview !== null && preview >= 0
            ? t('adjust.preview', { quantity: formatQuantity(preview), unit: product.unit })
            : undefined
        }
        error={errors.quantity?.message}
        {...register('quantity')}
      />

      <div className="flex flex-col gap-2">
        <TextareaField
          label={t('adjust.reason')}
          placeholder={t('adjust.reasonPlaceholder')}
          rows={2}
          error={errors.reason?.message}
          {...register('reason')}
        />
        <div role="group" aria-label={t('adjust.presets.label')} className="flex flex-wrap gap-2">
          {PRESETS.map((preset) => {
            const label = t(`adjust.presets.${preset}`);
            return (
              <FilterChip
                key={preset}
                active={reason.trim() === label}
                onClick={() => {
                  setValue('reason', label, { shouldValidate: true });
                }}
              >
                {label}
              </FilterChip>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col-reverse gap-2 md:flex-row md:justify-end">
        <Button variant="secondary" onClick={onDone} disabled={isSubmitting}>
          {t('form.cancel')}
        </Button>
        <Button type="submit" loading={isSubmitting} disabled={!online}>
          {t('adjust.submit')}
        </Button>
      </div>
    </form>
  );
}

interface AdjustStockDialogProps {
  open: boolean;
  /** Produit à corriger ; absent = l'utilisateur le choisit d'abord (page Mouvements). */
  product?: AdjustableProduct | null;
  onOpenChange: (open: boolean) => void;
}

const toAdjustable = (product: Product): AdjustableProduct => ({
  id: product.id,
  name: product.name,
  unit: product.unit.name,
  allowDecimals: product.unit.allowDecimals,
  stockQuantity: product.stockQuantity,
});

/** Correction manuelle du stock (casse, perte, don…), enregistrée comme mouvement « Ajustement ». */
export function AdjustStockDialog({ open, product = null, onOpenChange }: AdjustStockDialogProps) {
  const { t } = useTranslation('stock');
  const [picked, setPicked] = useState<AdjustableProduct | null>(null);
  const current = product ?? picked;

  const close = (next: boolean) => {
    if (!next) setPicked(null);
    onOpenChange(next);
  };

  return (
    <Modal
      open={open}
      onOpenChange={close}
      title={t('adjust.title')}
      description={
        current
          ? t('adjust.description', {
              name: current.name,
              quantity: formatQuantity(current.stockQuantity),
              unit: current.unit,
            })
          : t('adjust.pickDescription')
      }
    >
      {open && current && (
        <div className="flex flex-col gap-4">
          {!product && (
            <Button
              variant="ghost"
              size="sm"
              className="-mt-2 self-start"
              onClick={() => {
                setPicked(null);
              }}
            >
              <ArrowLeft aria-hidden className="size-4" strokeWidth={2} />
              {t('adjust.changeProduct')}
            </Button>
          )}
          <AdjustForm
            key={current.id}
            product={current}
            onDone={() => {
              close(false);
            }}
          />
        </div>
      )}
      {open && !current && (
        <ProductPicker
          onPick={(chosen) => {
            setPicked(toAdjustable(chosen));
          }}
        />
      )}
    </Modal>
  );
}
