import { SearchX } from 'lucide-react';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { EmptyState } from '@/shared/ui/EmptyState';
import { PageTitle } from '@/shared/ui/PageTitle';

/** 404 : « introuvable » et retour à la liste (CLAUDE.md, règle 7). */
export function PurchaseNotFound({
  title,
  backTo,
  backLabel,
}: {
  title: string;
  backTo: string;
  backLabel: string;
}) {
  return (
    <>
      <PageTitle title={title} />
      <EmptyState
        icon={SearchX}
        title={title}
        action={
          <ButtonLink to={backTo} variant="secondary">
            {backLabel}
          </ButtonLink>
        }
      />
    </>
  );
}
