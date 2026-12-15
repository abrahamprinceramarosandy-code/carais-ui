import { ExternalLink, TriangleAlert } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import type { DuplicateRecord } from '@/shared/api/duplicates';
import { usePendingLock } from '@/shared/hooks/usePendingLock';
import { formatPhone } from '@/shared/lib/format/phone';
import { Button } from './Button';

interface DuplicateWarningProps {
  message: string;
  duplicates: readonly DuplicateRecord[];
  onConfirm: () => void;
  onCancel: () => void;
  pending: boolean;
  /** Fiche d'un doublon (ouverte dans un nouvel onglet). */
  hrefFor: (id: string) => string;
  labels: { title: string; open: string; cancel: string; confirm: string };
}

/** 409 à la création (client, fournisseur semblable) : « Créer quand même » (confirmDuplicate) ou correction. */
export function DuplicateWarning({
  message,
  duplicates,
  onConfirm,
  onCancel,
  pending,
  hrefFor,
  labels,
}: DuplicateWarningProps) {
  const ref = useRef<HTMLDivElement>(null);
  const confirmLock = usePendingLock(pending);

  // L'avertissement apparaît sous un long formulaire : on l'amène à l'écran et on y place le focus
  useEffect(() => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    ref.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div
      ref={ref}
      role="alert"
      tabIndex={-1}
      className="flex flex-col gap-4 rounded-card border border-warning/40 bg-warning-bg p-4 focus-visible:outline-none md:p-5"
    >
      <div className="flex items-start gap-3 text-warning-fg">
        <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0" strokeWidth={2} />
        <div className="flex flex-col gap-1">
          <p className="font-semibold">{labels.title}</p>
          {message && <p className="text-sm">{message}</p>}
        </div>
      </div>
      <ul className="flex flex-col divide-y divide-border-subtle rounded-control border border-border bg-surface">
        {duplicates.map((duplicate) => (
          <li key={duplicate.id} className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 flex-col">
              <span className="truncate font-semibold text-text">{duplicate.name}</span>
              {duplicate.phone && (
                <span className="text-sm text-text-secondary tabular-nums">
                  {formatPhone(duplicate.phone)}
                </span>
              )}
            </div>
            <Link
              to={hrefFor(duplicate.id)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-semibold text-brand hover:text-brand-dark"
            >
              {labels.open}
              <ExternalLink aria-hidden className="size-4" strokeWidth={2} />
            </Link>
          </li>
        ))}
      </ul>
      <div className="flex flex-col-reverse gap-2 md:flex-row md:justify-end">
        <Button variant="secondary" onClick={onCancel} disabled={pending}>
          {labels.cancel}
        </Button>
        <Button
          variant="secondary"
          loading={confirmLock.busy}
          onClick={() => {
            if (confirmLock.busy) return;
            confirmLock.lock();
            onConfirm();
          }}
        >
          {labels.confirm}
        </Button>
      </div>
    </div>
  );
}
