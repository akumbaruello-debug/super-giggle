import { Skeleton } from '@/components/ui/Skeleton';

export default function TicketDetailLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-live="polite">
      <header className="space-y-4">
        <Skeleton className="h-8 w-40 rounded" />
        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-5 w-20" />
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
        <Skeleton className="h-7 w-3/4 max-w-md" />
        <div className="flex items-center gap-2">
          <Skeleton className="h-4 w-4" />
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-4 w-1" />
          <Skeleton className="h-4 w-32" />
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          <section>
            <Skeleton className="h-4 w-16" />
            <Skeleton className="mt-1 h-3 w-48" />
            <Skeleton className="mt-3 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-3/4" />
            <Skeleton className="mt-2 h-4 w-1/2" />
          </section>

          <section>
            <Skeleton className="h-4 w-20" />
            <Skeleton className="mt-1 h-3 w-52" />
            <Skeleton className="mt-3 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-5/6" />
            <Skeleton className="mt-2 h-4 w-4/5" />
          </section>
        </div>

        <aside className="space-y-6">
          <div className="card">
            <div className="card-header">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="mt-0.5 h-3 w-40" />
            </div>
            <div className="card-body">
              <div className="flex items-center gap-3">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="min-w-0 space-y-1">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-44" />
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <Skeleton className="h-4 w-16" />
            </div>
            <div className="card-body">
              <dl className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <Skeleton className="h-3 w-12" />
                  <Skeleton className="h-5 w-16 rounded-full" />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-5 w-16 rounded-full" />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-4 w-24" />
                </div>
                <div className="border-t border-border pt-3 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <Skeleton className="h-3 w-12" />
                    <Skeleton className="h-4 w-28" />
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <Skeleton className="h-3 w-20" />
                    <Skeleton className="h-4 w-28" />
                  </div>
                </div>
              </dl>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
