import { cn } from '@/shared/lib/cn';

function initials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  return `${first}${last}`.toUpperCase();
}

export function UserAvatar({
  fullName,
  muted = false,
  className,
}: {
  fullName: string;
  /** Compte désactivé : pastille grisée. */
  muted?: boolean;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white',
        muted ? 'bg-text-tertiary' : 'bg-ink',
        className,
      )}
    >
      {initials(fullName)}
    </span>
  );
}
