import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/shared/auth/session';
import { PageHeader } from '@/shared/ui/PageHeader';
import { PageTitle } from '@/shared/ui/PageTitle';
import { ChangePasswordForm } from '../components/ChangePasswordForm';
import { LoginIdentifiersCard } from '../components/LoginIdentifiersCard';
import { LogoutAllCard } from '../components/LogoutAllCard';
import { ProfileForm } from '../components/ProfileForm';

/** Données de la session (GET /auth/me) : pas de chargement propre à l'écran. */
export default function ProfilePage() {
  const { t } = useTranslation('auth');
  const user = useCurrentUser();

  return (
    <>
      <PageTitle title={t('profile.title')} />
      <PageHeader title={t('profile.title')} description={t('profile.description')} />
      <div className="flex max-w-4xl flex-col gap-5">
        <ProfileForm key={user.id} user={user} />
        <LoginIdentifiersCard user={user} />
        <ChangePasswordForm />
        <LogoutAllCard />
      </div>
    </>
  );
}
