import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Outlet } from 'react-router';
import { Logo } from '@/shared/ui/Logo';

const POINTS = ['one', 'two', 'three'] as const;

export default function AuthLayout() {
  const { t } = useTranslation('auth');

  return (
    <div className="grid flex-1 xl:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-ink px-14 py-12 xl:flex">
        <Logo variant="white" className="h-11 self-start" />
        <div className="flex max-w-lg flex-col gap-8">
          <span aria-hidden className="h-1 w-12 rounded-full bg-sand" />
          <p className="text-4xl leading-tight font-bold tracking-tight text-balance text-white">
            {t('brand.headline')}
          </p>
          <ul className="flex flex-col gap-4">
            {POINTS.map((point) => (
              <li key={point} className="flex items-start gap-3 text-base text-ink-muted">
                <Check aria-hidden className="mt-0.5 size-5 shrink-0 text-sand" strokeWidth={2} />
                {t(`brand.points.${point}`)}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm tracking-wide text-ink-muted">{t('brand.tagline')}</p>
      </aside>

      <main className="flex flex-col px-4 pt-8 pb-10 md:px-10 md:pt-12">
        <Logo className="h-9 self-start xl:hidden" />
        <div className="flex flex-1 justify-center pt-10 md:items-center md:pt-0">
          <div className="w-full max-w-100">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}
