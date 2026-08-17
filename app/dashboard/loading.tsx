import { Skeleton } from '@/components/ui/Skeleton';

export default function DashboardLoading() {
  return (
    <div className="space-y-6 md:space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <Skeleton className="h-3 w-36" />
          <Skeleton className="mt-1 h-8 w-48 sm:w-64" />
          <Skeleton className="mt-1 h-4 w-72 max-w-xl" />
        </div>
        <Skeleton className="mt-3 h-10 w-36 sm:mt-0 sm:w-40" />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 w-full" />
        ))}
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-8 w-20" />
        </div>
        <div className="rounded-xl border border-border-strong shadow-sm">
          <div className="p-2 sm:p-3">
            <ul className="divide-y divide-border-strong">
              {Array.from({ length: 4 }).map((_, i) => (
                <li key={i}>
                  <div className="flex items-center gap-3 rounded-md px-3 py-3">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex items-center gap-2">
                        <Skeleton className="h-3 w-20" />
                        <Skeleton className="h-4 w-16" />
                        <Skeleton className="h-4 w-12" />
                      </div>
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                    <Skeleton className="h-4 w-4" />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
