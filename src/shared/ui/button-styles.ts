import { cn } from '@/shared/lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'md' | 'sm' | 'icon' | 'iconSm';

const VARIANTS: Record<ButtonVariant, string> = {
  // Une seule action principale (orange) par écran
  primary: 'bg-brand text-white hover:bg-brand-dark active:bg-brand-dark',
  secondary:
    'border border-border-strong bg-surface text-text hover:border-text-disabled hover:bg-surface-alt',
  ghost: 'text-text-secondary hover:bg-border-subtle hover:text-text',
  // Confirmation d'une action destructive (suppression, désactivation) : rouge, texte blanc (6,5:1)
  danger: 'bg-danger text-white hover:bg-danger-fg active:bg-danger-fg',
};

const SIZES: Record<ButtonSize, string> = {
  md: 'h-11 px-5 text-md', // 44 px : cible tactile minimale
  sm: 'h-9.5 px-3.5 text-sm', // 38 px : bouton dans une ligne de liste
  // Boutons-icônes : sans padding (cn ne fusionne pas les classes : « px-0 » ajouté ne l'emporterait pas)
  icon: 'size-11 px-0 text-md',
  iconSm: 'h-9.5 w-11 px-0 text-sm',
};

/** Classes communes aux boutons et aux liens présentés comme des boutons. */
export function buttonClasses(variant: ButtonVariant, size: ButtonSize, fullWidth = false) {
  return cn(
    'inline-flex shrink-0 items-center justify-center gap-2 rounded-control font-semibold whitespace-nowrap transition-colors select-none',
    VARIANTS[variant],
    SIZES[size],
    fullWidth && 'w-full',
  );
}
