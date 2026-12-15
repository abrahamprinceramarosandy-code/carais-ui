import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { ApiError } from '@/shared/api/errors';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { formatDate } from '@/shared/lib/format/date';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PageTitle } from '@/shared/ui/PageTitle';
import { Skeleton } from '@/shared/ui/Skeleton';
import { TextLink } from '@/shared/ui/TextLink';
import { useInvitation } from '../api/queries';
import { AuthHeader } from '../components/AuthHeader';
import { InvitationForm } from '../components/InvitationForm';

function InvitationSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy>
      <Skeleton className="h-8 w-3/4" />
      <Skeleton className="h-5 w-full" />
      <Skeleton className="mt-4 h-12 w-full" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-11 w-full" />
    </div>
  );
}

function InvitationExpired() {
  const { t } = useTranslation('auth');
  return (
    <>
      <AuthHeader title={t('invitation.invalidTitle')} subtitle={t('invitation.invalidDescription')} />
      <TextLink to="/connexion" className="inline-flex min-h-11 items-center text-sm">
        {t('forgot.backToLogin')}
      </TextLink>
    </>
  );
}

export default function InvitationPage() {
  const { t } = useTranslation('auth');
  const params = useParams();
  const [searchParams] = useSearchParams();
  // L'API envoie /invitation?token=… ; /invitation/:token reste accepté
  const token = params.token ?? searchParams.get('token') ?? '';
  const navigate = useNavigate();
  const getErrorMessage = useErrorMessage();
  const invitation = useInvitation(token);
  const [expired, setExpired] = useState(false);

  const isNotFound = invitation.error instanceof ApiError && invitation.error.status === 404;

  let content;
  if (token === '' || expired || isNotFound) {
    content = <InvitationExpired />;
  } else if (invitation.isPending) {
    content = <InvitationSkeleton />;
  } else if (invitation.isError) {
    content = (
      <ErrorState
        title={t('invitation.invalidTitle')}
        message={getErrorMessage(invitation.error)}
        onRetry={() => void invitation.refetch()}
        retrying={invitation.isRefetching}
      />
    );
  } else {
    const { fullName, companyName, expiresAt } = invitation.data;
    content = (
      <>
        <AuthHeader
          title={t('invitation.title', { name: fullName })}
          subtitle={t('invitation.subtitle', { company: companyName })}
        />
        <p className="-mt-4 mb-6 text-sm text-text-secondary">
          {t('invitation.expires', { date: formatDate(expiresAt) })}
        </p>
        <InvitationForm
          token={token}
          onAccepted={() => {
            void navigate('/connexion?motif=compte-active', { replace: true });
          }}
          onExpired={() => {
            setExpired(true);
          }}
        />
      </>
    );
  }

  return (
    <>
      <PageTitle title={expired || isNotFound ? t('invitation.invalidTitle') : t('invitation.submit')} />
      {content}
    </>
  );
}
