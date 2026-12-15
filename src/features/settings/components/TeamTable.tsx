import { KeyRound, Pencil, Send, UserCheck, UserX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ROLES } from '@/shared/auth/permissions';
import type { Role } from '@/shared/auth/types';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { formatPhone } from '@/shared/lib/format/phone';
import { DataTable, type DataTableColumn } from '@/shared/ui/DataTable';
import { type RowAction, RowActions } from '@/shared/ui/RowActions';
import { SelectField } from '@/shared/ui/SelectField';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import type { StatusKey } from '@/shared/ui/status/status-map';
import { UserAvatar } from '@/shared/ui/UserAvatar';
import type { TeamMember } from '../api/types';

export interface TeamTableHandlers {
  onRoleChange: (member: TeamMember, role: Role) => void;
  onEdit: (member: TeamMember) => void;
  onSendLink: (member: TeamMember) => void;
  onDeactivate: (member: TeamMember) => void;
  onReactivate: (member: TeamMember) => void;
}

interface TeamTableProps extends TeamTableHandlers {
  members: readonly TeamMember[];
  isLoading: boolean;
  currentUserId: string;
  /** Membre dont une modification est en cours (sélecteur désactivé, nouveau rôle affiché sans attendre). */
  busy: { id: string; role?: Role } | null;
}

function memberStatus(member: TeamMember): StatusKey {
  if (!member.isActive) return 'userInactive';
  return member.invitationPending ? 'userInvited' : 'userActive';
}

/** Le compte connecté en premier, puis les actifs par nom, puis les désactivés. */
function sortMembers(members: readonly TeamMember[], currentUserId: string): TeamMember[] {
  return [...members].sort(
    (a, b) =>
      Number(b.id === currentUserId) - Number(a.id === currentUserId) ||
      Number(b.isActive) - Number(a.isActive) ||
      a.fullName.localeCompare(b.fullName, 'fr'),
  );
}

export function TeamTable({ members, isLoading, currentUserId, busy, ...handlers }: TeamTableProps) {
  const { t } = useTranslation('settings');
  const { t: tc } = useTranslation();
  const online = useOnlineStatus();
  const roleOptions = ROLES.map((role) => ({ value: role, label: tc(`roles.${role}`) }));
  const isSelf = (member: TeamMember) => member.id === currentUserId;

  const person = (member: TeamMember) => (
    <div className="flex min-w-0 items-center gap-3">
      <UserAvatar fullName={member.fullName} muted={!member.isActive} />
      <div className="flex min-w-0 flex-col items-start gap-1">
        <span className="truncate font-semibold text-text">{member.fullName}</span>
        {isSelf(member) ? (
          <span className="text-sm text-text-secondary">{t('team.you')}</span>
        ) : (
          <StatusBadge status={memberStatus(member)} />
        )}
      </div>
    </div>
  );

  const contact = (member: TeamMember) => (
    <div className="flex min-w-0 flex-col gap-0.5 text-sm">
      {member.phone && <span className="text-text tabular-nums">{formatPhone(member.phone)}</span>}
      {member.email && <span className="truncate text-text-secondary">{member.email}</span>}
    </div>
  );

  const role = (member: TeamMember) =>
    isSelf(member) ? (
      <span className="inline-flex h-7 items-center self-start rounded-pill bg-ink px-2.5 text-xs font-semibold text-white">
        {tc(`roles.${member.role}`)}
      </span>
    ) : (
      <SelectField
        label={t('team.roleLabel', { name: member.fullName })}
        hideLabel
        className="w-44"
        options={roleOptions}
        value={busy?.id === member.id && busy.role ? busy.role : member.role}
        disabled={!online || !member.isActive || busy?.id === member.id}
        onChange={(event) => {
          const next = ROLES.find((value) => value === event.target.value);
          if (next && next !== member.role) handlers.onRoleChange(member, next);
        }}
      />
    );

  const actions = (member: TeamMember) => {
    if (isSelf(member)) return null;
    const list: RowAction[] = [
      {
        id: 'edit',
        label: t('team.actions.edit'),
        icon: Pencil,
        disabled: !online,
        onSelect: () => {
          handlers.onEdit(member);
        },
      },
    ];
    if (member.isActive) {
      list.push(
        {
          id: 'link',
          label: member.invitationPending ? t('team.actions.resendInvitation') : t('team.actions.newLink'),
          icon: member.invitationPending ? Send : KeyRound,
          disabled: !online,
          onSelect: () => {
            handlers.onSendLink(member);
          },
        },
        {
          id: 'deactivate',
          label: t('team.actions.deactivate'),
          icon: UserX,
          danger: true,
          disabled: !online,
          onSelect: () => {
            handlers.onDeactivate(member);
          },
        },
      );
    } else {
      list.push({
        id: 'reactivate',
        label: t('team.actions.reactivate'),
        icon: UserCheck,
        disabled: !online || busy?.id === member.id,
        onSelect: () => {
          handlers.onReactivate(member);
        },
      });
    }
    return <RowActions label={t('team.actionsLabel', { name: member.fullName })} actions={list} />;
  };

  const columns: DataTableColumn<TeamMember>[] = [
    { id: 'person', header: t('team.columns.person'), cell: person },
    { id: 'contact', header: t('team.columns.contact'), cell: contact, visibleFrom: 'xl' },
    { id: 'role', header: t('team.columns.role'), cell: role },
    {
      id: 'abilities',
      header: t('team.columns.abilities'),
      cell: (member) => (
        <span className="text-sm text-text-secondary">{t(`team.abilities.${member.role}`)}</span>
      ),
    },
    { id: 'actions', header: '', cell: actions, align: 'right', className: 'w-14' },
  ];

  return (
    <DataTable
      caption={t('team.caption')}
      rows={sortMembers(members, currentUserId)}
      columns={columns}
      getRowId={(member) => member.id}
      isLoading={isLoading}
      skeletonRows={3}
      renderCard={(member) => (
        <div className="flex flex-col gap-3">
          <div className="flex items-start justify-between gap-3">
            {person(member)}
            {actions(member)}
          </div>
          {role(member)}
          <p className="text-sm text-text-secondary">{t(`team.abilities.${member.role}`)}</p>
        </div>
      )}
    />
  );
}
