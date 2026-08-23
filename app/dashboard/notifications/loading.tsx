import { Skeleton } from '@/components/ui/Skeleton';

export default function NotificationsLoading() {
  return (
    <div className="surface-canvas p-8" aria-busy="true" aria-live="polite">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="card">
          <div className="card-header">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="mt-1 h-3 w-32" />
              </div>
              <Skeleton className="mt-2 h-8 w-36 rounded sm:mt-0" />
            </div>

            <div className="flex gap-2 mt-4">
              <Skeleton className="h-8 w-56 rounded" />
              <Skeleton className="h-8 w-24 rounded" />
            </div>
          </div>

          <div className="divide-y divide-border-strong">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="p-3">
                <div className="flex items-start gap-3">
                  <div className="w-3/4 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <Skeleton className="h-5 w-24 rounded" />
                      <Skeleton className="h-3 w-16" />
                    </div>
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-5/6" />
                  </div>
                  <div className="flex gap-1">
                    <Skeleton className="h-6 w-6 rounded" />
                    <Skeleton className="h-6 w-6 rounded" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
