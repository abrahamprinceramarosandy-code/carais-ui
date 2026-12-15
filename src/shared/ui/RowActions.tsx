import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Ellipsis, type LucideIcon } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

export interface RowAction {
  id: string;
  label: string;
  icon: LucideIcon;
  onSelect: () => void;
  disabled?: boolean;
  /** Action destructive (désactiver, supprimer) : libellé rouge. */
  danger?: boolean;
}

const ITEM =
  'flex h-11 cursor-pointer items-center gap-2.5 rounded-item px-3 text-sm outline-none select-none data-highlighted:bg-surface-alt data-disabled:cursor-not-allowed data-disabled:opacity-60';

/** Menu « … » des actions secondaires d'une ligne de liste. */
export function RowActions({ label, actions }: { label: string; actions: readonly RowAction[] }) {
  if (actions.length === 0) return null;
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        aria-label={label}
        className="flex size-11 shrink-0 items-center justify-center rounded-control text-text-secondary transition-colors hover:bg-border-subtle hover:text-text"
      >
        <Ellipsis aria-hidden className="size-5" strokeWidth={1.8} />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={4}
          className="z-50 min-w-56 rounded-card border border-border bg-surface p-1.5 shadow-overlay"
        >
          {actions.map(({ id, label: itemLabel, icon: Icon, onSelect, disabled, danger }) => (
            <DropdownMenu.Item
              key={id}
              disabled={disabled}
              onSelect={onSelect}
              className={cn(ITEM, danger ? 'text-danger-fg' : 'text-text')}
            >
              <Icon
                aria-hidden
                className={cn('size-4.5', danger ? 'text-danger-fg' : 'text-text-secondary')}
                strokeWidth={1.8}
              />
              {itemLabel}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
