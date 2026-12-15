import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { applyFieldErrors } from '@/shared/api/form-errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { todayIsoDate } from '@/shared/lib/format/date';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';
import { SelectField } from '@/shared/ui/SelectField';
import { Switch } from '@/shared/ui/Switch';
import { TextField } from '@/shared/ui/TextField';
import { notify } from '@/shared/ui/toast';
import { useUpdateSequence } from '../api/mutations';
import type { DocumentSequence } from '../api/types';
import {
  PADDING_MAX,
  PADDING_MIN,
  PREFIX_MAX_LENGTH,
  parseNextNumber,
  previewDocumentNumber,
} from '../lib/document-sequence';
import {
  createSequenceSchema,
  SEQUENCE_FIELDS,
  type SequenceFormValues,
  toSequencePayload,
} from '../schemas/sequence-schema';

const PADDING_OPTIONS = Array.from({ length: PADDING_MAX - PADDING_MIN + 1 }, (_, index) => {
  const value = String(PADDING_MIN + index);
  return { value, label: value };
});

function SequenceForm({ sequence, onDone }: { sequence: DocumentSequence; onDone: () => void }) {
  const { t } = useTranslation('settings');
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const update = useUpdateSequence(sequence.type);
  const [formError, setFormError] = useState<string | null>(null);
  const current = sequence.nextNumber;
  const schema = useMemo(() => createSequenceSchema(t, current), [t, current]);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SequenceFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      prefix: sequence.prefix,
      padding: sequence.padding,
      yearly: sequence.yearly,
      nextNumber: String(current),
    },
  });
  const [prefix, padding, yearly, nextNumberText] = useWatch({
    control,
    name: ['prefix', 'padding', 'yearly', 'nextNumber'],
  });
  const typed = parseNextNumber(nextNumberText);
  const next = typed !== null && typed >= current ? typed : current;
  // Année en cours dans le fuseau de l'entreprise, comme l'aperçu de l'API
  const year = todayIsoDate().slice(0, 4);
  const format = (value: number) =>
    previewDocumentNumber(prefix.trim(), value, padding, yearly ? year : null);
  // Avancer le compteur laisse des numéros inutilisés pour toujours : on le dit avant l'enregistrement
  let jump: string | null = null;
  if (next === current + 1) jump = t('invoicing.sequences.nextNumberJumpOne', { from: format(current) });
  else if (next > current)
    jump = t('invoicing.sequences.nextNumberJump', { from: format(current), to: format(next - 1) });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await update.mutateAsync(toSequencePayload(values, current));
      notify.success(t('invoicing.sequences.saved'));
      onDone();
    } catch (error) {
      setFormError(applyFieldErrors(error, setError, SEQUENCE_FIELDS) ? null : getErrorMessage(error));
    }
  });

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-5">
      {formError && <Alert tone="danger">{formError}</Alert>}
      <div className="grid gap-5 md:grid-cols-3">
        <TextField
          className="md:col-span-2"
          label={t('invoicing.sequences.prefix')}
          hint={t('invoicing.sequences.prefixHint')}
          maxLength={PREFIX_MAX_LENGTH}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          error={errors.prefix?.message}
          {...register('prefix')}
        />
        <SelectField
          label={t('invoicing.sequences.padding')}
          options={PADDING_OPTIONS}
          error={errors.padding?.message}
          {...register('padding', { valueAsNumber: true })}
        />
      </div>
      <Switch
        label={t('invoicing.sequences.yearly')}
        hint={t('invoicing.sequences.yearlyHint', {
          example: previewDocumentNumber(prefix.trim(), 1, padding, year),
        })}
        {...register('yearly')}
      />
      {sequence.yearly && !yearly && <Alert tone="info">{t('invoicing.sequences.continuousHint')}</Alert>}
      <TextField
        label={t('invoicing.sequences.nextNumber')}
        hint={t('invoicing.sequences.nextNumberHint')}
        inputMode="numeric"
        autoComplete="off"
        inputClassName="tabular-nums"
        error={errors.nextNumber?.message}
        {...register('nextNumber')}
      />
      <div className="flex flex-col gap-1 rounded-control bg-surface-alt px-4 py-3">
        <span className="text-sm text-text-secondary">{t('invoicing.sequences.preview')}</span>
        <output className="text-lg font-semibold text-text tabular-nums">{format(next)}</output>
      </div>
      {jump && <Alert tone="warning">{jump}</Alert>}
      <div className="flex flex-col-reverse gap-2 md:flex-row md:justify-end">
        <Button variant="secondary" onClick={onDone} disabled={isSubmitting}>
          {t('form.cancel')}
        </Button>
        <Button type="submit" loading={isSubmitting} disabled={!online}>
          {t('form.save')}
        </Button>
      </div>
    </form>
  );
}

interface SequenceDialogProps {
  sequence: DocumentSequence | null;
  onClose: () => void;
}

export function SequenceDialog({ sequence, onClose }: SequenceDialogProps) {
  const { t } = useTranslation('settings');
  return (
    <Modal
      open={sequence !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={
        sequence
          ? t('invoicing.sequences.dialogTitle', { document: t(`invoicing.documentTypes.${sequence.type}`) })
          : ''
      }
      description={t('invoicing.sequences.dialogDescription')}
    >
      {sequence && <SequenceForm key={sequence.type} sequence={sequence} onDone={onClose} />}
    </Modal>
  );
}
