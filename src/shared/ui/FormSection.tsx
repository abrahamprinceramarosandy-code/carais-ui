import type { ReactNode } from 'react';
import { Card } from './Card';

export function FormSection({
  title,
  description,
  children,
}: {
  title: string;
  /** Explication sous le titre (facultative). */
  description?: string;
  children: ReactNode;
}) {
  return (
    <Card className="p-4 md:p-6">
      <div className="mb-5 flex flex-col gap-1">
        <h2 className="text-base font-semibold text-text">{title}</h2>
        {description && <p className="text-sm text-text-secondary">{description}</p>}
      </div>
      <div className="grid gap-5 md:grid-cols-2">{children}</div>
    </Card>
  );
}
