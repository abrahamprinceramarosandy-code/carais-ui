import { UserPlus, UsersRound } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useCurrentUser } from '@/shared/auth/session';
import type { Role } from '@/shared/auth/types';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { notify } from '@/shared/ui/toast';
import { useReinviteMember, useUpdateMember } from '../api/mutations';
import { useTeam } from '../api/queries';
import type { TeamMember } from '../api/types';
import { InvitationDialog, type InvitationResult } from '../components/InvitationDialog';
import { MemberFormDialog } from '../components/MemberFormDialog';
import { SettingsLayout } from '../components/SettingsLayout';
import { TeamTable } from '../components/TeamTable';

export default function TeamSettingsPage() {
  const { t } = useTranslation('settings');
  const { t: tc } = useTranslation();
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const currentUser = useCurrentUser();
  const team = useTeam();
  const update = useUpdateMember();
  const reinvite = useReinviteMember();

  const [form, setForm] = useState<{ open: boolean; member: TeamMember | null }>({
    open: false,
    member: null,
  });
  const [invitation, setInvitation] = useState<InvitationResult | null>(null);
  const [deactivating, setDeactivating] = useState<TeamMember | null>(null);
  const [promoting, setPromoting] = useState<TeamMember | null>(null);

  const changeRole = (member: TeamMember, role: Role) => {
    update.mutate(
      { id: member.id, body: { role } },
      {
        onSuccess: (saved) => {
          notify.success(t('team.roleChanged', { name: saved.fullName, role: tc(`roles.${saved.role}`) }));
          setPromoting(null);
        },
        onError: (error) => {
          notify.error(getErrorMessage(error));
          setPromoting(null);
        },
      },
    );
  };

  const setActive = (member: TeamMember, isActive: boolean) => {
    update.mutate(
      { id: member.id, body: { isActive } },
      {
        onSuccess: (saved) => {
          notify.success(t(isActive ? 'team.reactivated' : 'team.deactivated', { name: saved.fullName }));
          setDeactivating(null);
        },
        onError: (error) => {
          if (isActive) notify.error(getErrorMessage(error));
        },
      },
    );
  };

  const sendLink = (member: TeamMember) => {
    reinvite.mutate(member.id, {
      onSuccess: (result) => {
        setInvitation({
          name: member.fullName,
          invitation: result,
          kind: member.invitationPending ? 'invite' : 'link',
        });
      },
      onError: (error) => {
        notify.error(getErrorMessage(error));
      },
    });
  };

  const inviteButton = (
    <Button
      disabled={!online}
      onClick={() => {
        setForm({ open: true, member: null });
      }}
    >
      <UserPlus aria-hidden className="size-4.5" strokeWidth={2} />
      {t('team.invite')}
    </Button>
  );

  const others = (team.data ?? []).filter((member) => member.id !== currentUser.id);
  const busy = update.isPending
    ? { id: update.variables.id, role: update.variables.body.role }
    : reinvite.isPending
      ? { id: reinvite.variables }
      : null;

  return (
    <SettingsLayout sectionTitle={t('team.title')} actions={inviteButton}>
      <Card className="overflow-hidden">
        <h2 className="p-4 text-base font-semibold text-text md:px-6 md:pt-6">{t('team.title')}</h2>
        {team.isError && !team.data ? (
          <ErrorState
            title={t('team.error')}
            message={getErrorMessage(team.error)}
            onRetry={() => void team.refetch()}
            retrying={team.isRefetching}
          />
        ) : (
          <>
            <TeamTable
              members={team.data ?? []}
              isLoading={team.isPending}
              currentUserId={currentUser.id}
              busy={busy}
              onRoleChange={(member, role) => {
                if (role === 'ADMIN') setPromoting(member);
                else changeRole(member, role);
              }}
              onEdit={(member) => {
                setForm({ open: true, member });
              }}
              onSendLink={sendLink}
              onDeactivate={(member) => {
                update.reset();
                setDeactivating(member);
              }}
              onReactivate={(member) => {
                setActive(member, true);
              }}
            />
            {!team.isPending && others.length === 0 && (
              <div className="border-t border-border-subtle">
                <EmptyState
                  icon={UsersRound}
                  title={t('team.empty.title')}
                  description={t('team.empty.description')}
                />
              </div>
            )}
          </>
        )}
      </Card>

      <MemberFormDialog
        open={form.open}
        member={form.member}
        onOpenChange={(open) => {
          setForm((current) => ({ ...current, open }));
        }}
        onInvited={(member, result) => {
          setForm({ open: false, member: null });
          setInvitation({ name: member.fullName, invitation: result, kind: 'invite' });
        }}
        onUpdated={() => {
          setForm({ open: false, member: null });
        }}
      />
      <InvitationDialog
        result={invitation}
        onClose={() => {
          setInvitation(null);
        }}
      />
      <ConfirmDialog
        open={deactivating !== null}
        onOpenChange={(open) => {
          if (!open) setDeactivating(null);
        }}
        title={t('team.deactivateConfirm.title', { name: deactivating?.fullName ?? '' })}
        message={t('team.deactivateConfirm.message', { name: deactivating?.fullName ?? '' })}
        confirmLabel={t('team.deactivateConfirm.confirm')}
        tone="danger"
        pending={update.isPending}
        error={update.error ? getErrorMessage(update.error) : null}
        onConfirm={() => {
          if (deactivating) setActive(deactivating, false);
        }}
      />
      <ConfirmDialog
        open={promoting !== null}
        onOpenChange={(open) => {
          if (!open) setPromoting(null);
        }}
        title={t('team.adminConfirm.title', { name: promoting?.fullName ?? '' })}
        message={t('team.adminConfirm.message')}
        confirmLabel={t('team.adminConfirm.confirm')}
        pending={update.isPending}
        onConfirm={() => {
          if (promoting) changeRole(promoting, 'ADMIN');
        }}
      />
    </SettingsLayout>
  );
}
