import type { ReactNode } from 'react';

export function AuthHeader({ title, subtitle }: { title: string; subtitle?: ReactNode }) {
  return (
    <header className="mb-7 flex flex-col gap-2">
      <h1 className="text-title font-bold tracking-tight text-text">{title}</h1>
      {subtitle && <p className="text-md text-text-secondary">{subtitle}</p>}
    </header>
  );
}
