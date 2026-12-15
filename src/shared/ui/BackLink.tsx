import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router';

export function BackLink({ to, label }: { to: string; label: string }) {
  return (
    <Link
      to={to}
      className="mb-3 -ml-1 inline-flex min-h-11 items-center gap-1.5 rounded-item px-1 text-sm font-medium text-text-secondary transition-colors hover:text-text md:mb-2"
    >
      <ArrowLeft aria-hidden className="size-4" strokeWidth={2} />
      {label}
    </Link>
  );
}
