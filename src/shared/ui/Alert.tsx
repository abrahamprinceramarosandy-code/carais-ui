import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

export type AlertTone = 'danger' | 'warning' | 'success' | 'info';

const TONES: Record<AlertTone, { box: string; icon: typeof Info }> = {
  danger: { box: 'border-danger/25 bg-danger-bg text-danger-fg', icon: CircleAlert },
  warning: { box: 'border-warning/30 bg-warning-bg text-warning-fg', icon: TriangleAlert },
  success: { box: 'border-success/25 bg-success-bg text-success-fg', icon: CircleCheck },
  info: { box: 'border-info/20 bg-info-bg text-info-fg', icon: Info },
};

export function Alert({
  tone,
  children,
  className,
}: {
  tone: AlertTone;
  children: ReactNode;
  className?: string;
}) {
  const { box, icon: Icon } = TONES[tone];
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn('flex items-start gap-2.5 rounded-control border px-3.5 py-3 text-sm', box, className)}
    >
      <Icon aria-hidden className="mt-px size-4.5 shrink-0" strokeWidth={2} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
