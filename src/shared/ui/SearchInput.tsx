import { Search, X } from 'lucide-react';
import { type KeyboardEvent, type Ref, useId } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';

interface SearchInputProps {
  label: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
  ref?: Ref<HTMLInputElement>;
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
}

export function SearchInput({
  label,
  placeholder,
  value,
  onChange,
  className,
  ref,
  onKeyDown,
}: SearchInputProps) {
  const { t } = useTranslation();
  const id = useId();
  return (
    <div className={cn('relative', className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-text-secondary"
        strokeWidth={1.8}
      />
      <input
        ref={ref}
        id={id}
        type="search"
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        onKeyDown={onKeyDown}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        className="h-11 w-full rounded-control border border-border-strong bg-surface pr-11 pl-10 text-md text-text transition-colors placeholder:text-text-disabled hover:border-text-disabled focus:border-ink focus:ring-3 focus:ring-ink/12 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          aria-label={t('actions.clearSearch')}
          onClick={() => {
            onChange('');
          }}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-control text-text-secondary hover:text-text"
        >
          <X aria-hidden className="size-4.5" strokeWidth={1.8} />
        </button>
      )}
    </div>
  );
}
