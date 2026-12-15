import { CircleCheck, CircleOff, MessageSquareText, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { type RowAction, RowActions } from '@/shared/ui/RowActions';
import { Skeleton } from '@/shared/ui/Skeleton';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { notify } from '@/shared/ui/toast';
import { useDeleteReminderTemplate, useSaveReminderTemplate } from '../api/mutations';
import { useReminderTemplates } from '../api/queries';
import type { ReminderTemplate } from '../api/types';
import { ReminderTemplateDialog } from '../components/ReminderTemplateDialog';
import { SettingsLayout } from '../components/SettingsLayout';

/** Modèles des messages de relance. */
export default function ReminderTemplatesSettingsPage() {
  const { t } = useTranslation('settings');
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const templates = useReminderTemplates();
  const save = useSaveReminderTemplate();
  const remove = useDeleteReminderTemplate();
  const [dialog, setDialog] = useState<{ open: boolean; template: ReminderTemplate | null }>({
    open: false,
    template: null,
  });
  const [toRemove, setToRemove] = useState<ReminderTemplate | null>(null);

  const toggle = (template: ReminderTemplate) => {
    save.mutate(
      { id: template.id, body: { isActive: !template.isActive } },
      {
        onSuccess: () => {
          notify.success(
            t(template.isActive ? 'reminders.deactivated' : 'reminders.reactivated', { name: template.name }),
          );
        },
        onError: (error) => {
          notify.error(getErrorMessage(error));
        },
      },
    );
  };

  const actionsFor = (template: ReminderTemplate): RowAction[] => [
    {
      id: 'edit',
      label: t('reminders.actions.edit'),
      icon: Pencil,
      disabled: !online,
      onSelect: () => {
        setDialog({ open: true, template });
      },
    },
    {
      id: 'toggle',
      label: template.isActive ? t('reminders.actions.deactivate') : t('reminders.actions.reactivate'),
      icon: template.isActive ? CircleOff : CircleCheck,
      disabled: !online || save.isPending,
      onSelect: () => {
        toggle(template);
      },
    },
    {
      id: 'remove',
      label: t('reminders.actions.remove'),
      icon: Trash2,
      danger: true,
      disabled: !online,
      onSelect: () => {
        remove.reset();
        setToRemove(template);
      },
    },
  ];

  let body;
  if (templates.isPending) {
    body = (
      <div aria-busy className="flex flex-col gap-3 p-4 md:p-6">
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton key={index} className="h-16 w-full" />
        ))}
      </div>
    );
  } else if (templates.isError) {
    body = (
      <ErrorState
        title={t('reminders.error')}
        message={getErrorMessage(templates.error)}
        onRetry={() => void templates.refetch()}
        retrying={templates.isRefetching}
      />
    );
  } else if (templates.data.length === 0) {
    body = (
      <EmptyState
        icon={MessageSquareText}
        title={t('reminders.empty.title')}
        description={t('reminders.empty.description')}
      />
    );
  } else {
    body = (
      <ul
        aria-label={t('reminders.caption')}
        className="divide-y divide-border-subtle border-t border-border-subtle"
      >
        {templates.data.map((template) => (
          <li key={template.id} className="flex items-start justify-between gap-4 px-4 py-3 md:px-6">
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-text">{template.name}</span>
                {!template.isActive && <StatusBadge status="templateInactive" />}
              </div>
              <span className="text-sm text-text-secondary">
                {template.minDaysOverdue > 0
                  ? t('reminders.fromDays', { count: template.minDaysOverdue })
                  : t('reminders.fromDue')}
                {' · '}
                {template.usageCount > 0
                  ? t('reminders.usage', { count: template.usageCount })
                  : t('reminders.unused')}
              </span>
              <p className="line-clamp-2 text-sm whitespace-pre-line text-text-secondary">{template.body}</p>
            </div>
            <RowActions
              label={t('reminders.actionsLabel', { name: template.name })}
              actions={actionsFor(template)}
            />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <SettingsLayout
      sectionTitle={t('reminders.title')}
      actions={
        <Button
          disabled={!online}
          onClick={() => {
            setDialog({ open: true, template: null });
          }}
        >
          <Plus aria-hidden className="size-4.5" strokeWidth={2} />
          {t('reminders.add')}
        </Button>
      }
    >
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-1 p-4 md:px-6 md:pt-6">
          <h2 className="text-base font-semibold text-text">{t('reminders.title')}</h2>
          <p className="text-sm text-text-secondary">{t('reminders.description')}</p>
        </div>
        {body}
      </Card>
      <ReminderTemplateDialog
        open={dialog.open}
        template={dialog.template}
        onOpenChange={(open) => {
          setDialog((current) => ({ ...current, open }));
        }}
      />
      <ConfirmDialog
        open={toRemove !== null}
        onOpenChange={(next) => {
          if (!next) setToRemove(null);
        }}
        title={toRemove ? t('reminders.confirmRemove.title', { name: toRemove.name }) : ''}
        message={t('reminders.confirmRemove.message')}
        confirmLabel={t('reminders.confirmRemove.confirm')}
        tone="danger"
        pending={remove.isPending}
        error={remove.error ? getErrorMessage(remove.error) : null}
        onConfirm={() => {
          if (!toRemove) return;
          remove.mutate(toRemove.id, {
            onSuccess: () => {
              notify.success(t('reminders.removed', { name: toRemove.name }));
              setToRemove(null);
            },
          });
        }}
      />
    </SettingsLayout>
  );
}
