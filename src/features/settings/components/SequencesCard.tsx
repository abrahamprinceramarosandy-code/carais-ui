import { Pencil } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { ErrorState } from '@/shared/ui/ErrorState';
import { Skeleton } from '@/shared/ui/Skeleton';
import { useDocumentSequences } from '../api/queries';
import type { DocumentSequence } from '../api/types';
import { sortSequences } from '../lib/document-sequence';
import { SequenceDialog } from './SequenceDialog';

export function SequencesCard() {
  const { t } = useTranslation('settings');
  const online = useOnlineStatus();
  const getErrorMessage = useErrorMessage();
  const sequences = useDocumentSequences();
  const [editing, setEditing] = useState<DocumentSequence | null>(null);

  let body;
  if (sequences.isPending) {
    body = (
      <div aria-busy className="flex flex-col gap-3 p-4 md:p-6">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-10 w-full" />
        ))}
      </div>
    );
  } else if (sequences.isError) {
    body = (
      <ErrorState
        title={t('invoicing.sequences.error')}
        message={getErrorMessage(sequences.error)}
        onRetry={() => void sequences.refetch()}
        retrying={sequences.isRefetching}
      />
    );
  } else {
    body = (
      <ul
        aria-label={t('invoicing.sequences.title')}
        className="divide-y divide-border-subtle border-t border-border-subtle"
      >
        {sortSequences(sequences.data).map((sequence) => {
          const document = t(`invoicing.documentTypes.${sequence.type}`);
          return (
            <li key={sequence.type} className="flex items-center justify-between gap-4 px-4 py-2.5 md:px-6">
              <div className="flex min-w-0 flex-col gap-0.5 md:flex-row md:items-center md:gap-6">
                <span className="text-md font-medium text-text md:w-60">{document}</span>
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-sm text-text-secondary tabular-nums md:text-md md:text-text">
                    {sequence.preview}
                  </span>
                  <span className="text-sm text-text-secondary">
                    {sequence.yearly ? t('invoicing.sequences.yearlyOn') : t('invoicing.sequences.yearlyOff')}
                  </span>
                </span>
              </div>
              <Button
                variant="ghost"
                size="iconSm"
                aria-label={t('invoicing.sequences.editLabel', { document })}
                disabled={!online}
                onClick={() => {
                  setEditing(sequence);
                }}
              >
                <Pencil aria-hidden className="size-4.5" strokeWidth={1.8} />
              </Button>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-1 p-4 md:px-6 md:pt-6">
        <h2 className="text-base font-semibold text-text">{t('invoicing.sequences.title')}</h2>
        <p className="text-sm text-text-secondary">{t('invoicing.sequences.description')}</p>
      </div>
      {body}
      <SequenceDialog
        sequence={editing}
        onClose={() => {
          setEditing(null);
        }}
      />
    </Card>
  );
}
