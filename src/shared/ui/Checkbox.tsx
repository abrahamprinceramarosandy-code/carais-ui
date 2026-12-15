import { type ComponentProps, useId } from 'react';
import { cn } from '@/shared/lib/cn';

export interface CheckboxProps extends Omit<ComponentProps<'input'>, 'type' | 'id'> {
  label: string;
}

export function Checkbox({ label, className, ...props }: CheckboxProps) {
  const id = useId();
  return (
    <div className={cn('flex min-h-11 items-center gap-2.5', className)}>
      <input
        id={id}
        type="checkbox"
        className="size-5 shrink-0 cursor-pointer rounded-item accent-brand"
        {...props}
      />
      <label htmlFor={id} className="cursor-pointer text-sm text-text">
        {label}
      </label>
    </div>
  );
}
