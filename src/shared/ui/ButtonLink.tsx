import { Link, type LinkProps } from 'react-router';
import { cn } from '@/shared/lib/cn';
import { type ButtonSize, type ButtonVariant, buttonClasses } from './button-styles';

interface ButtonLinkProps extends LinkProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Hors connexion, une action d'écriture est désactivée (lien inerte et grisé). */
  disabled?: boolean;
}

/** Lien de navigation présenté comme un bouton (« Nouveau client »…). */
export function ButtonLink({
  variant = 'primary',
  size = 'md',
  disabled = false,
  className,
  onClick,
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      aria-disabled={disabled || undefined}
      tabIndex={disabled ? -1 : undefined}
      onClick={(event) => {
        if (disabled) event.preventDefault();
        else onClick?.(event);
      }}
      className={cn(
        buttonClasses(variant, size),
        disabled && 'pointer-events-none cursor-not-allowed opacity-60',
        className,
      )}
      {...props}
    />
  );
}
