import { FileQuestion } from 'lucide-react';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { Card } from '@/shared/ui/Card';
import { EmptyState } from '@/shared/ui/EmptyState';

export function DocumentNotFound({
  title,
  description,
  backLabel,
  backTo,
}: {
  title: string;
  description: string;
  backLabel: string;
  backTo: string;
}) {
  return (
    <Card>
      <EmptyState
        icon={FileQuestion}
        title={title}
        description={description}
        action={
          <ButtonLink to={backTo} variant="secondary">
            {backLabel}
          </ButtonLink>
        }
      />
    </Card>
  );
}
