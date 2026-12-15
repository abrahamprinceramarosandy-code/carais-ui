import { Skeleton } from './Skeleton';

export function FormSkeleton({ sections = 3 }: { sections?: number }) {
  return (
    <div aria-busy className="flex max-w-4xl flex-col gap-5">
      {Array.from({ length: sections }, (_, index) => (
        <Skeleton key={index} className="h-48 w-full rounded-card" />
      ))}
    </div>
  );
}
