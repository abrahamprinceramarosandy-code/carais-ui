import { Link, type LinkProps } from 'react-router';
import { cn } from '@/shared/lib/cn';

export function TextLink({ className, ...props }: LinkProps) {
  return (
    <Link
      className={cn(
        'rounded-item font-semibold text-brand underline-offset-4 transition-colors hover:text-brand-dark hover:underline',
        className,
      )}
      {...props}
    />
  );
}
