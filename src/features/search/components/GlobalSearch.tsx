import { Search } from 'lucide-react';
import { type RefObject, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';
import { SearchInput } from '@/shared/ui/SearchInput';
import { Skeleton } from '@/shared/ui/Skeleton';
import { type GroupSearch, MIN_SEARCH_LENGTH, useGlobalSearch } from '../api/queries';

function GroupResults({ group, query, q, onNavigate }: GroupSearch & { q: string; onNavigate: () => void }) {
  const { t } = useTranslation();
  const headingId = `recherche-${group.id}`;
  const data = query.data;

  let body;
  if (query.isPending) {
    body = <Skeleton className="h-11 w-full rounded-control" />;
  } else if (query.isError && !data) {
    body = (
      <div className="flex items-center justify-between gap-3 px-3 py-2">
        <p className="text-sm text-danger-fg">{t('search.error')}</p>
        <Button variant="ghost" size="sm" onClick={() => void query.refetch()}>
          {t('actions.retry')}
        </Button>
      </div>
    );
  } else if (!data || data.hits.length === 0) {
    return null;
  } else {
    body = (
      <ul className="flex flex-col">
        {data.hits.map((hit) => (
          <li key={hit.id}>
            <Link
              to={hit.href}
              onClick={onNavigate}
              className="flex min-h-11 flex-col justify-center rounded-control px-3 py-1.5 hover:bg-surface-alt focus-visible:bg-surface-alt"
            >
              <span className="truncate text-sm font-semibold text-text">
                {hit.title ?? t('search.draft')}
              </span>
              {hit.subtitle && <span className="truncate text-xs text-text-secondary">{hit.subtitle}</span>}
            </Link>
          </li>
        ))}
        {data.total > data.hits.length && (
          <li>
            <Link
              to={`${group.listPath}?${new URLSearchParams({ q }).toString()}`}
              onClick={onNavigate}
              className="flex min-h-11 items-center rounded-control px-3 text-sm font-semibold text-brand hover:text-brand-dark"
            >
              {t('search.seeAll', { count: data.total })}
            </Link>
          </li>
        )}
      </ul>
    );
  }

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-1">
      <h3 id={headingId} className="px-3 text-xs font-semibold text-text-secondary">
        {t(`search.groups.${group.id}`)}
      </h3>
      {body}
    </section>
  );
}

function SearchPanel({
  inputRef,
  onNavigate,
}: {
  inputRef: RefObject<HTMLInputElement | null>;
  onNavigate: () => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const q = useDebouncedValue(text.trim());
  const groups = useGlobalSearch(q);
  const ready = q.length >= MIN_SEARCH_LENGTH;
  const settled = groups.every(({ query }) => !query.isPending);
  const firstHit = groups.flatMap(({ query }) => query.data?.hits ?? [])[0];
  const empty = ready && settled && firstHit === undefined && groups.every(({ query }) => !query.isError);

  return (
    <div className="flex flex-col gap-4">
      <SearchInput
        ref={inputRef}
        label={t('search.label')}
        placeholder={t('search.placeholder')}
        value={text}
        onChange={setText}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || !firstHit) return;
          event.preventDefault();
          onNavigate();
          void navigate(firstHit.href);
        }}
      />
      <div className="-mx-2 flex max-h-96 flex-col gap-4 overflow-y-auto px-2">
        {!ready && <p className="px-3 text-sm text-text-secondary">{t('search.hint')}</p>}
        {ready &&
          groups.map((group) => (
            <GroupResults key={group.group.id} {...group} q={q} onNavigate={onNavigate} />
          ))}
        <p role="status" className={cn('px-3 text-sm text-text-secondary', !empty && 'sr-only')}>
          {empty ? t('search.none', { q }) : ''}
        </p>
      </div>
    </div>
  );
}

/**
 * Recherche globale : clients, produits, fournisseurs et numéros de documents, selon le rôle.
 * Ordinateur : champ de la barre du haut (Ctrl K) ; téléphone : loupe de l'en-tête.
 */
export function GlobalSearch({ variant }: { variant: 'field' | 'icon' }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (variant !== 'field') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'k' || !(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      setOpen(true);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [variant]);

  const trigger =
    variant === 'field' ? (
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          setOpen(true);
        }}
        className="flex h-11 w-full max-w-130 items-center gap-2.5 rounded-control border border-border-alt bg-surface-alt px-3.5 text-left text-md text-text-secondary transition-colors hover:border-border-strong"
      >
        <Search aria-hidden className="size-4.5 shrink-0" strokeWidth={2} />
        <span className="truncate">{t('search.placeholder')}</span>
      </button>
    ) : (
      <Button
        variant="ghost"
        size="icon"
        aria-label={t('search.open')}
        aria-haspopup="dialog"
        onClick={() => {
          setOpen(true);
        }}
      >
        <Search aria-hidden className="size-5" strokeWidth={1.8} />
      </Button>
    );

  return (
    <>
      {trigger}
      <Modal open={open} onOpenChange={setOpen} title={t('search.title')} initialFocus={input}>
        {open && (
          <SearchPanel
            inputRef={input}
            onNavigate={() => {
              setOpen(false);
            }}
          />
        )}
      </Modal>
    </>
  );
}
