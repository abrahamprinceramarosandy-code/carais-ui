import { useTranslation } from 'react-i18next';

function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return words
    .slice(0, 2)
    .map((word) => word[0] ?? '')
    .join('')
    .toUpperCase();
}

/** Logo de l'entreprise, ou ses initiales tant qu'aucun logo n'est enregistré. */
export function CompanyLogo({ name, logoUrl }: { name: string; logoUrl: string | null | undefined }) {
  const { t } = useTranslation('settings');
  return logoUrl ? (
    <img
      src={logoUrl}
      alt={t('company.logo.alt', { name })}
      className="size-24 shrink-0 rounded-card border border-border bg-surface object-contain p-2"
    />
  ) : (
    <span
      aria-hidden
      className="flex size-24 shrink-0 items-center justify-center rounded-card border border-dashed border-border-strong bg-brand-tint text-2xl font-bold text-brand"
    >
      {initials(name)}
    </span>
  );
}
