import logoColor from '@/assets/brand/carais-logo.svg';
import logoWhite from '@/assets/brand/carais-logo-white.svg';
import symbolWhite from '@/assets/brand/carais-symbole-white.svg';
import symbol from '@/assets/brand/carais-symbole.svg';
import { env } from '@/shared/config/env';
import { cn } from '@/shared/lib/cn';

const SOURCES = { color: logoColor, white: logoWhite, symbol, symbolWhite } as const;

/** Proportions des SVG (viewBox) : width / height réservent la place avant le chargement (pas de décalage). */
const WORDMARK = { width: 2198, height: 647 };
const SQUARE = { width: 512, height: 512 };
const SIZES = { color: WORDMARK, white: WORDMARK, symbol: SQUARE, symbolWhite: SQUARE } as const;

export interface LogoProps {
  /** color : fond clair · white : fond bleu · symbol / symbolWhite : icône seule */
  variant?: keyof typeof SOURCES;
  className?: string;
  /** Logo purement décoratif (le nom est déjà écrit à côté). */
  decorative?: boolean;
}

export function Logo({ variant = 'color', className, decorative = false }: LogoProps) {
  return (
    <img
      src={SOURCES[variant]}
      width={SIZES[variant].width}
      height={SIZES[variant].height}
      alt={decorative ? '' : env.appName}
      className={cn('block w-auto select-none', className)}
      draggable={false}
    />
  );
}
