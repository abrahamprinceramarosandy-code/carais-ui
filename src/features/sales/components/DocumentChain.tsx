import { Check, ChevronRight } from 'lucide-react';
import { Fragment } from 'react';
import { Link } from 'react-router';

export interface ChainStep {
  label: string;
  /** Lien vers le document ; absent pour le document affiché. */
  to?: string;
  current?: boolean;
}

/** Chaîne documentaire : « ✓ Devis D-0142 › Commande ». */
export function DocumentChain({ label, steps }: { label: string; steps: readonly ChainStep[] }) {
  return (
    <nav aria-label={label}>
      <ol className="flex flex-wrap items-center gap-1.5 text-sm">
        {steps.map((step, index) => (
          <Fragment key={step.label}>
            {index > 0 && (
              <li aria-hidden className="text-text-tertiary">
                <ChevronRight className="size-3.5" strokeWidth={2} />
              </li>
            )}
            <li>
              {step.current ? (
                <span
                  aria-current="page"
                  className="inline-flex h-7 items-center rounded-pill bg-ink px-2.5 font-semibold text-white"
                >
                  {step.label}
                </span>
              ) : (
                <Link
                  to={step.to ?? '#'}
                  className="inline-flex min-h-11 items-center gap-1 font-medium text-success-fg hover:underline"
                >
                  <Check aria-hidden className="size-4" strokeWidth={2} />
                  {step.label}
                </Link>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}
