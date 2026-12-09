import { Card, Skeleton } from '../ui';

/** Three summary cards with the same padding and typography footprint as their loaded values. */
export default function SummarySkeleton({ className, compact = false }: { className: string; compact?: boolean }) {
  if (compact) return (
    <div className={className} aria-hidden="true">
      <Card className="space-y-4">
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-9 w-40 max-w-full" />
        <Skeleton className="h-4 w-32" />
        <div className="grid grid-cols-2 gap-4 border-t border-border pt-4">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </Card>
    </div>
  );
  return (
    <div className={className} aria-hidden="true">
      {['first', 'second', 'third'].map((key) => (
        <Card key={key} className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <Skeleton className="h-5 w-24 max-w-full" />
            <Skeleton className="mt-1 h-8 w-32 max-w-full" />
            <Skeleton className="mt-1 h-4 w-28 max-w-full" />
          </div>
          <Skeleton className="size-10 shrink-0 rounded-control" />
        </Card>
      ))}
    </div>
  );
}
