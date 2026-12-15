import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { applyFieldErrors } from '@/shared/api/form-errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { todayIsoDate } from '@/shared/lib/format/date';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { SelectField } from '@/shared/ui/SelectField';
import { TextareaField } from '@/shared/ui/TextareaField';
import { TextField } from '@/shared/ui/TextField';
import { notify } from '@/shared/ui/toast';
import { useCreateCollectionAction } from '../api/mutations';
import { type ActionFormValues, createActionSchema, toActionPayload } from '../schemas/collection-schemas';

const DEFAULTS: ActionFormValues = { type: 'CALL', message: '', nextActionDate: '', nextActionNote: '' };

/** Appel ou note, avec prochaine action pour l'agenda. */
export function ActionForm({ customerId }: { customerId: string }) {
  const { t } = useTranslation('collections');
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const create = useCreateCollectionAction(customerId);
  const [formError, setFormError] = useState<string | null>(null);
  const today = todayIsoDate();
  const schema = useMemo(() => createActionSchema(t, today), [t, today]);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ActionFormValues>({ resolver: zodResolver(schema), defaultValues: DEFAULTS });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await create.mutateAsync(toActionPayload(values));
      reset(DEFAULTS);
      notify.success(t('action.created'));
    } catch (error) {
      setFormError(
        applyFieldErrors(error, setError, ['type', 'message', 'nextActionDate', 'nextActionNote'])
          ? null
          : getErrorMessage(error),
      );
    }
  });

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-3">
      <h3 className="text-md font-semibold text-text">{t('action.title')}</h3>
      {formError && <Alert tone="danger">{formError}</Alert>}
      <SelectField
        label={t('action.type')}
        options={(['CALL', 'NOTE'] as const).map((value) => ({ value, label: t(`action.types.${value}`) }))}
        {...register('type')}
      />
      <TextareaField
        label={t('action.message')}
        placeholder={t('action.messagePlaceholder')}
        rows={2}
        error={errors.message?.message}
        {...register('message')}
      />
      <div className="grid gap-3 md:grid-cols-2">
        <TextField
          label={t('action.nextAction')}
          type="date"
          compact
          min={today}
          error={errors.nextActionDate?.message}
          {...register('nextActionDate')}
        />
        <TextField
          label={t('action.nextActionNote')}
          compact
          autoComplete="off"
          {...register('nextActionNote')}
        />
      </div>
      <Button
        type="submit"
        variant="secondary"
        className="self-start"
        loading={isSubmitting}
        disabled={!online}
      >
        {t('action.submit')}
      </Button>
    </form>
  );
}
