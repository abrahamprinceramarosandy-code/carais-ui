import { Package } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { resolveApiAssetUrl } from '@/shared/api/asset-url';
import { cn } from '@/shared/lib/cn';

const SIZES = {
  // Vignette d'une ligne de liste (40 px)
  xs: { box: 'size-10 rounded-item', icon: 'size-5', pixels: 40 },
  sm: { box: 'size-14 rounded-control', icon: 'size-6', pixels: 56 },
  lg: { box: 'size-28 rounded-card', icon: 'size-10', pixels: 112 },
} as const;

/**
 * Photo du produit (`photoUrl` relatif à l'API, versionné), ou une icône tant qu'il n'y en a pas.
 * `decorative` : le nom du produit est déjà écrit à côté (liste), la photo n'est pas annoncée une seconde fois.
 * Vignette : chargée seulement à l'approche de l'écran (l'API ne fournit que l'image d'origine, 2 Mo au plus).
 */
export function ProductPhoto({
  name,
  photoUrl,
  size = 'lg',
  decorative = false,
}: {
  name: string;
  photoUrl: string | null | undefined;
  size?: keyof typeof SIZES;
  decorative?: boolean;
}) {
  const { t } = useTranslation('stock');
  const { box, icon, pixels } = SIZES[size];
  return photoUrl ? (
    <img
      src={resolveApiAssetUrl(photoUrl)}
      alt={decorative ? '' : t('detail.photo.alt', { name })}
      width={pixels}
      height={pixels}
      loading={size === 'xs' ? 'lazy' : undefined}
      decoding="async"
      className={cn('shrink-0 border border-border bg-surface object-cover', box)}
    />
  ) : (
    <span
      aria-hidden
      className={cn(
        'flex shrink-0 items-center justify-center border bg-surface-alt text-text-tertiary',
        // Liste : simple emplacement ; fiche : cadre en pointillés (photo à ajouter)
        size === 'xs' ? 'border-border-subtle' : 'border-dashed border-border-strong',
        box,
      )}
    >
      <Package className={icon} strokeWidth={1.5} />
    </span>
  );
}
