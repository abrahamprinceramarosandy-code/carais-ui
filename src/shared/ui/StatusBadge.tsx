import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { STATUS_TONES, type StatusKey, type StatusTone } from './status/status-map';

const TONE_CLASSES: Record<StatusTone, { badge: string; dot: string }> = {
  success: { badge: 'bg-success-bg text-success-fg', dot: 'bg-success' },
  info: { badge: 'bg-info-bg text-info-fg', dot: 'bg-info' },
  warning: { badge: 'bg-warning-bg text-warning-fg', dot: 'bg-warning' },
  danger: { badge: 'bg-danger-bg text-danger-fg', dot: 'bg-danger' },
  neutral: { badge: 'bg-neutral-bg text-neutral-fg', dot: 'bg-neutral' },
};

interface StatusBadgeProps {
  status: StatusKey;
  /** Précision après le libellé (« Manque 30 »). */
  detail?: string;
  className?: string;
}

export function StatusBadge({ status, detail, className }: StatusBadgeProps) {
  const { t } = useTranslation();
  const tone = TONE_CLASSES[STATUS_TONES[status]];
  return (
    <span
      className={cn(
        // w-fit : jamais étiré par un parent en colonne flex
        'inline-flex h-6 w-fit items-center gap-1.5 rounded-pill px-2 text-xs font-semibold whitespace-nowrap',
        tone.badge,
        className,
      )}
    >
      <span aria-hidden className={cn('size-1.5 shrink-0 rounded-full', tone.dot)} />
      {t(`statuses.${status}`)}
      {detail !== undefined && <span className="tabular-nums">{detail}</span>}
    </span>
  );
}
