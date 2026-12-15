import { zodResolver } from '@hookform/resolvers/zod';
import { Copy, MessageCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { applyFieldErrors } from '@/shared/api/form-errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useCopyToClipboard } from '@/shared/hooks/useCopyToClipboard';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { isHttpsUrl, openPendingWindow } from '@/shared/lib/external-link';
import { formatDate, todayIsoDate } from '@/shared/lib/format/date';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { SelectField } from '@/shared/ui/SelectField';
import { Skeleton } from '@/shared/ui/Skeleton';
import { TextareaField } from '@/shared/ui/TextareaField';
import { TextField } from '@/shared/ui/TextField';
import { notify } from '@/shared/ui/toast';
import { useSendReminder } from '../api/mutations';
import { useReminderPreview } from '../api/queries';
import type { OpenInvoice, ReminderPreview } from '../api/types';
import {
  createReminderSchema,
  type ReminderFormValues,
  toReminderPayload,
} from '../schemas/collection-schemas';

const FIELDS = ['message', 'templateId', 'nextActionDate', 'nextActionNote'] as const;

function MessageForm({
  invoice,
  preview,
  templateId,
  onTemplateChange,
}: {
  invoice: OpenInvoice;
  preview: ReminderPreview;
  templateId: string;
  onTemplateChange: (id: string) => void;
}) {
  const { t } = useTranslation('collections');
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const send = useSendReminder(invoice.id);
  const { copy } = useCopyToClipboard();
  const [formError, setFormError] = useState<string | null>(null);
  const today = todayIsoDate();
  const schema = useMemo(() => createReminderSchema(t, today), [t, today]);
  // Aucun modèle choisi : celui que l'API suggère selon le retard
  const currentTemplate = templateId !== '' ? templateId : (preview.template?.id ?? '');
  const {
    register,
    handleSubmit,
    setError,
    reset,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<ReminderFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      templateId: currentTemplate,
      message: preview.message,
      nextActionDate: '',
      nextActionNote: '',
    },
  });
  const busy = isSubmitting || send.isPending;

  const record = async (channel: 'WHATSAPP' | 'COPY', values: ReminderFormValues) => {
    setFormError(null);
    try {
      const sent = await send.mutateAsync(toReminderPayload(values, channel));
      reset({ ...values, nextActionDate: '', nextActionNote: '' });
      return sent;
    } catch (error) {
      setFormError(applyFieldErrors(error, setError, FIELDS) ? null : getErrorMessage(error));
      return null;
    }
  };

  // WhatsApp : la fenêtre reçoit le lien wa.me renvoyé par l'API
  const sendWhatsapp = () => {
    const target = openPendingWindow();
    void handleSubmit(
      async (values) => {
        const sent = await record('WHATSAPP', values);
        if (target && isHttpsUrl(sent?.whatsappUrl)) target.location.href = sent.whatsappUrl;
        else target?.close();
        if (sent) notify.success(t('reminder.sent'));
      },
      () => target?.close(),
    )();
  };

  // Copie pendant le clic (le presse-papiers l'exige), puis la relance est notée dans l'historique
  const copyMessage = () => {
    void (async () => {
      const copied = await copy(getValues('message'));
      if (!copied) {
        notify.error(t('reminder.copyFailed'));
        return;
      }
      await handleSubmit(async (values) => {
        if (await record('COPY', values)) notify.success(t('reminder.copied'));
      })();
    })();
  };

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
      }}
      className="flex flex-col gap-4"
    >
      {formError && <Alert tone="danger">{formError}</Alert>}
      {preview.templates.length > 0 && (
        <SelectField
          label={t('reminder.template')}
          options={preview.templates.map((template) => ({
            value: template.id,
            label: template.suggested ? t('reminder.suggested', { name: template.name }) : template.name,
          }))}
          value={currentTemplate}
          onChange={(event) => {
            onTemplateChange(event.target.value);
          }}
          disabled={busy}
        />
      )}
      <TextareaField
        label={t('reminder.message')}
        rows={7}
        error={errors.message?.message}
        {...register('message')}
      />
      <div className="grid gap-3 md:grid-cols-2">
        <TextField
          label={t('reminder.nextAction')}
          type="date"
          compact
          min={today}
          error={errors.nextActionDate?.message}
          {...register('nextActionDate')}
        />
        <TextField
          label={t('reminder.nextActionNote')}
          compact
          autoComplete="off"
          error={errors.nextActionNote?.message}
          {...register('nextActionNote')}
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button className="flex-1" onClick={sendWhatsapp} loading={busy} disabled={!online}>
          {!busy && <MessageCircle aria-hidden className="size-4.5" strokeWidth={2} />}
          {t('reminder.whatsapp')}
        </Button>
        <Button variant="secondary" onClick={copyMessage} disabled={!online || busy}>
          <Copy aria-hidden className="size-4.5" strokeWidth={1.8} />
          {t('reminder.copy')}
        </Button>
      </div>
      {preview.reminderCount > 0 && (
        <p className="text-sm text-text-secondary">
          {t('reminder.count', { count: preview.reminderCount })}{' '}
          {preview.lastReminder &&
            t('reminder.last', {
              date: formatDate(preview.lastReminder.date),
              template: preview.lastReminder.template
                ? t('reminder.lastTemplate', { name: preview.lastReminder.template })
                : '',
            })}
        </p>
      )}
    </form>
  );
}

/** Relance d'une facture : message prérempli par l'API selon le retard, modifiable. */
export function ReminderForm({ invoice }: { invoice: OpenInvoice }) {
  const { t } = useTranslation('collections');
  const getErrorMessage = useErrorMessage();
  const [templateId, setTemplateId] = useState('');
  const preview = useReminderPreview(invoice.id, templateId);

  if (preview.isPending) {
    return (
      <div aria-busy className="flex flex-col gap-3">
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }
  if (preview.isError) {
    return <Alert tone="danger">{`${t('reminder.previewError')} ${getErrorMessage(preview.error)}`}</Alert>;
  }
  if (preview.data.templates.length === 0) return <Alert tone="info">{t('reminder.noTemplate')}</Alert>;
  return (
    // Nouveau modèle choisi : le message prérempli change, le formulaire repart de celui-ci
    <MessageForm
      key={`${invoice.id}-${preview.data.template?.id ?? ''}`}
      invoice={invoice}
      preview={preview.data}
      templateId={templateId}
      onTemplateChange={setTemplateId}
    />
  );
}
