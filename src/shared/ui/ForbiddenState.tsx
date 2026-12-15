import { Lock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PageTitle } from './PageTitle';
import { TextLink } from './TextLink';

export function ForbiddenState({ homePath }: { homePath: string }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center gap-4 px-4 py-16 text-center">
      <PageTitle title={t('forbidden.title')} />
      <span className="flex size-12 items-center justify-center rounded-full bg-neutral-bg text-neutral">
        <Lock aria-hidden className="size-6" strokeWidth={1.8} />
      </span>
      <div className="flex max-w-sm flex-col gap-1">
        <h1 className="text-xl font-bold text-text">{t('forbidden.title')}</h1>
        <p className="text-sm text-text-secondary">{t('forbidden.description')}</p>
      </div>
      <TextLink to={homePath} className="inline-flex min-h-11 items-center text-sm">
        {t('forbidden.backHome')}
      </TextLink>
    </div>
  );
}
