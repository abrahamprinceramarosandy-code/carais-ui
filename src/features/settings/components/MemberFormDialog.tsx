import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { applyFieldErrors } from '@/shared/api/form-errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { ROLES } from '@/shared/auth/permissions';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';
import { SelectField } from '@/shared/ui/SelectField';
import { TextField } from '@/shared/ui/TextField';
import { notify } from '@/shared/ui/toast';
import { useCreateMember, useUpdateMember } from '../api/mutations';
import type { Invitation, TeamMember } from '../api/types';
import {
  createMemberSchema,
  EMPTY_MEMBER,
  MEMBER_FIELDS,
  type MemberFormValues,
  memberToFormValues,
  toCreateMemberPayload,
  toUpdateMemberPayload,
} from '../schemas/member-schema';

interface MemberFormProps {
  /** null = invitation d'une nouvelle personne. */
  member: TeamMember | null;
  onCancel: () => void;
  onInvited: (member: TeamMember, invitation: Invitation) => void;
  onUpdated: () => void;
}

function MemberForm({ member, onCancel, onInvited, onUpdated }: MemberFormProps) {
  const { t } = useTranslation('settings');
  const { t: tc } = useTranslation();
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const create = useCreateMember();
  const update = useUpdateMember();
  const [formError, setFormError] = useState<string | null>(null);
  const schema = useMemo(() => createMemberSchema(t), [t]);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<MemberFormValues>({
    resolver: zodResolver(schema),
    defaultValues: member ? memberToFormValues(member) : EMPTY_MEMBER,
  });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      if (member) {
        await update.mutateAsync({ id: member.id, body: toUpdateMemberPayload(member, values) });
        notify.success(t('team.updated'));
        onUpdated();
      } else {
        const created = await create.mutateAsync(toCreateMemberPayload(values));
        onInvited(created.user, created.invitation);
      }
    } catch (error) {
      setFormError(applyFieldErrors(error, setError, MEMBER_FIELDS) ? null : getErrorMessage(error));
    }
  });

  const roleOptions = ROLES.map((role) => ({ value: role, label: tc(`roles.${role}`) }));

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-5">
      {formError && <Alert tone="danger">{formError}</Alert>}
      <TextField
        label={t('team.form.fullName')}
        autoComplete="off"
        error={errors.fullName?.message}
        {...register('fullName')}
      />
      <TextField
        label={t('team.form.email')}
        type="email"
        inputMode="email"
        autoCapitalize="none"
        spellCheck={false}
        autoComplete="off"
        required
        hint={t('team.form.emailHint')}
        error={errors.email?.message}
        {...register('email')}
      />
      <TextField
        label={t('team.form.phone')}
        type="tel"
        inputMode="tel"
        placeholder={t('team.form.phonePlaceholder')}
        hint={t('team.form.phoneHint')}
        autoComplete="off"
        error={errors.phone?.message}
        {...register('phone')}
      />
      {!member && (
        <SelectField
          label={t('team.form.role')}
          options={roleOptions}
          error={errors.role?.message}
          {...register('role')}
        />
      )}
      <div className="flex flex-col-reverse gap-2 md:flex-row md:justify-end">
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          {t('team.form.cancel')}
        </Button>
        <Button type="submit" loading={isSubmitting} disabled={!online}>
          {member ? t('team.form.submitEdit') : t('team.form.submitInvite')}
        </Button>
      </div>
    </form>
  );
}

interface MemberFormDialogProps extends Omit<MemberFormProps, 'onCancel'> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Inviter une personne (nom, contact, rôle) ou modifier ses coordonnées. */
export function MemberFormDialog({
  open,
  onOpenChange,
  member,
  onInvited,
  onUpdated,
}: MemberFormDialogProps) {
  const { t } = useTranslation('settings');
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={member ? t('team.form.editTitle') : t('team.form.inviteTitle')}
      description={member ? undefined : t('team.form.inviteDescription')}
    >
      {open && (
        <MemberForm
          key={member?.id ?? 'new'}
          member={member}
          onCancel={() => {
            onOpenChange(false);
          }}
          onInvited={onInvited}
          onUpdated={onUpdated}
        />
      )}
    </Modal>
  );
}
