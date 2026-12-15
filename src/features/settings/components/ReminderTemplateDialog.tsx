import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { applyFieldErrors } from '@/shared/api/form-errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { Checkbox } from '@/shared/ui/Checkbox';
import { Modal } from '@/shared/ui/Modal';
import { TextareaField } from '@/shared/ui/TextareaField';
import { TextField } from '@/shared/ui/TextField';
import { notify } from '@/shared/ui/toast';
import { useSaveReminderTemplate } from '../api/mutations';
import type { ReminderTemplate } from '../api/types';
import {
  createReminderTemplateSchema,
  EMPTY_REMINDER_TEMPLATE,
  REMINDER_TEMPLATE_FIELDS,
  type ReminderTemplateFormValues,
  reminderTemplateToFormValues,
  TEMPLATE_VARIABLES,
  toReminderTemplatePayload,
} from '../schemas/reminder-template-schema';

function TemplateForm({ template, onDone }: { template: ReminderTemplate | null; onDone: () => void }) {
  const { t } = useTranslation('settings');
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const save = useSaveReminderTemplate();
  const [formError, setFormError] = useState<string | null>(null);
  const schema = useMemo(() => createReminderTemplateSchema(t), [t]);
  const bodyRef = useRef<HTMLTextAreaElement | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<ReminderTemplateFormValues>({
    resolver: zodResolver(schema),
    defaultValues: template ? reminderTemplateToFormValues(template) : EMPTY_REMINDER_TEMPLATE,
  });
  const body = register('body');

  /** Insère {variable} à l'endroit du curseur (à la fin si le champ n'a pas encore été touché). */
  const insert = (variable: string) => {
    const text = getValues('body');
    const field = bodyRef.current;
    const start = field?.selectionStart ?? text.length;
    const end = field?.selectionEnd ?? text.length;
    const token = `{${variable}}`;
    setValue('body', `${text.slice(0, start)}${token}${text.slice(end)}`, { shouldDirty: true });
    requestAnimationFrame(() => {
      field?.focus();
      field?.setSelectionRange(start + token.length, start + token.length);
    });
  };

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    const payload = toReminderTemplatePayload(values);
    try {
      await save.mutateAsync(template ? { id: template.id, body: payload } : { id: null, body: payload });
      notify.success(t('reminders.saved'));
      onDone();
    } catch (error) {
      setFormError(
        applyFieldErrors(error, setError, REMINDER_TEMPLATE_FIELDS) ? null : getErrorMessage(error),
      );
    }
  });

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-5">
      {formError && <Alert tone="danger">{formError}</Alert>}
      <TextField
        label={t('reminders.form.name')}
        placeholder={t('reminders.form.namePlaceholder')}
        autoComplete="off"
        error={errors.name?.message}
        {...register('name')}
      />
      <TextField
        label={t('reminders.form.minDaysOverdue')}
        hint={t('reminders.form.minDaysOverdueHint')}
        type="number"
        inputMode="numeric"
        min={0}
        step={1}
        className="md:max-w-56"
        error={errors.minDaysOverdue?.message}
        {...register('minDaysOverdue', { valueAsNumber: true })}
      />
      <div className="flex flex-col gap-2">
        <TextareaField
          label={t('reminders.form.body')}
          rows={7}
          error={errors.body?.message}
          {...body}
          ref={(element) => {
            body.ref(element);
            bodyRef.current = element;
          }}
        />
        <div role="group" aria-label={t('reminders.form.variables')} className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-text">{t('reminders.form.variables')}</span>
          <div className="flex flex-wrap gap-2">
            {TEMPLATE_VARIABLES.map((variable) => (
              <Button
                key={variable}
                variant="secondary"
                size="sm"
                aria-label={t('reminders.form.insert', {
                  label: t(`reminders.form.variableNames.${variable}`),
                })}
                onClick={() => {
                  insert(variable);
                }}
              >
                {t(`reminders.form.variableNames.${variable}`)}
              </Button>
            ))}
          </div>
          <p className="text-sm text-text-secondary">{t('reminders.form.variablesHint')}</p>
        </div>
      </div>
      <Checkbox label={t('reminders.form.isActive')} {...register('isActive')} />
      <div className="flex flex-col-reverse gap-2 md:flex-row md:justify-end">
        <Button variant="secondary" onClick={onDone} disabled={isSubmitting}>
          {t('reminders.form.cancel')}
        </Button>
        <Button type="submit" loading={isSubmitting} disabled={!online}>
          {t('reminders.form.submit')}
        </Button>
      </div>
    </form>
  );
}

interface ReminderTemplateDialogProps {
  open: boolean;
  /** null = nouveau modèle. */
  template: ReminderTemplate | null;
  onOpenChange: (open: boolean) => void;
}

export function ReminderTemplateDialog({ open, template, onOpenChange }: ReminderTemplateDialogProps) {
  const { t } = useTranslation('settings');
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={template ? t('reminders.form.editTitle') : t('reminders.form.createTitle')}
    >
      <TemplateForm
        key={template?.id ?? 'new'}
        template={template}
        onDone={() => {
          onOpenChange(false);
        }}
      />
    </Modal>
  );
}
