import { useTranslation } from 'react-i18next';
import { homePathFor } from '@/shared/auth/redirect';
import { useCurrentUser } from '@/shared/auth/session';
import { PageTitle } from '@/shared/ui/PageTitle';
import { TextLink } from '@/shared/ui/TextLink';

export default function NotFoundPage() {
  const { t } = useTranslation();
  const user = useCurrentUser();
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-16 text-center">
      <PageTitle title={t('notFound.title')} />
      <h1 className="text-xl font-bold text-text">{t('notFound.title')}</h1>
      <p className="text-sm text-text-secondary">{t('notFound.description')}</p>
      <TextLink to={homePathFor(user.role)} className="inline-flex min-h-11 items-center text-sm">
        {t('notFound.backHome')}
      </TextLink>
    </div>
  );
}
