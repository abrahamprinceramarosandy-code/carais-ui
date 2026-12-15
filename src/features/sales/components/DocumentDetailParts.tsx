import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { can } from '@/shared/auth/permissions';
import { useCurrentUser } from '@/shared/auth/session';
import { formatDate } from '@/shared/lib/format/date';
import { Card } from '@/shared/ui/Card';
import { Skeleton } from '@/shared/ui/Skeleton';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import type { StatusKey } from '@/shared/ui/status/status-map';
import type { DocumentActivity } from '../api/types';
import { ActivityTimeline } from '@/shared/ui/ActivityTimeline';

export function InfoItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-sm text-text-secondary">{label}</dt>
      <dd className="text-md font-medium text-text">{children}</dd>
    </div>
  );
}

/** Nom du client, lien vers sa fiche pour les rôles qui voient les clients (pas le magasinier). */
export function CustomerLink({ customer }: { customer: { id: string; name: string } }) {
  const { role } = useCurrentUser();
  return can(role, 'customers.view') ? (
    <Link to={`/clients/${customer.id}`} className="text-text hover:text-brand hover:underline">
      {customer.name}
    </Link>
  ) : (
    customer.name
  );
}

export function DetailSkeleton() {
  return (
    <div aria-busy className="flex flex-col gap-4">
      <Skeleton className="h-10 w-72" />
      <Skeleton className="h-28 w-full rounded-card" />
      <Skeleton className="h-64 w-full rounded-card" />
    </div>
  );
}

export interface LinkedDocument {
  id: string;
  label: string;
  to: string;
  /** Absente quand l'API ne la donne pas (facture d'une commande). */
  date?: string;
  badge: StatusKey;
}

/** Documents liés (livraisons d'une commande, factures…) : numéro, date, état. */
export function LinkedDocuments({
  title,
  documents,
  empty,
}: {
  title: string;
  documents: readonly LinkedDocument[];
  empty: string;
}) {
  return (
    <Card className="p-4 md:p-5">
      <h2 className="mb-3 text-base font-semibold text-text">{title}</h2>
      {documents.length === 0 ? (
        <p className="text-sm text-text-secondary">{empty}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border-subtle">
          {documents.map((doc) => (
            <li key={doc.id} className="flex min-h-11 items-center justify-between gap-3 py-2">
              <Link
                to={doc.to}
                className="flex flex-col font-medium text-text hover:text-brand hover:underline"
              >
                <span className="tabular-nums">{doc.label}</span>
                {doc.date && (
                  <span className="text-xs font-normal text-text-secondary tabular-nums">
                    {formatDate(doc.date)}
                  </span>
                )}
              </Link>
              <StatusBadge status={doc.badge} />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function ActivityCard({
  activity,
  describe,
}: {
  activity: readonly DocumentActivity[];
  describe: (entry: DocumentActivity) => string;
}) {
  const { t } = useTranslation('sales');
  return (
    <Card className="p-4 md:p-5">
      <h2 className="mb-4 text-base font-semibold text-text">{t('detail.activity.title')}</h2>
      <ActivityTimeline activity={activity} describe={describe} />
    </Card>
  );
}
