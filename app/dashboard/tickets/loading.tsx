import { Skeleton } from '@/components/ui/Skeleton';

export default function UserTicketsLoading() {
  return (
    <div className="space-y-6 sm:space-y-8" aria-busy="true" aria-live="polite">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="mt-1 h-8 w-44 sm:w-56" />
          <Skeleton className="mt-1 h-4 w-72 max-w-xl" />
        </div>
        <Skeleton className="mt-3 h-9 w-32 sm:mt-0" />
      </div>

      <div className="rounded-xl border border-border-strong bg-card shadow-sm">
        <div className="flex flex-col gap-3 p-3 sm:p-4 lg:flex-row lg:items-center lg:gap-4">
          <Skeleton className="h-10 w-full rounded-lg lg:flex-1" />
          <div className="flex gap-1.5">
            <Skeleton className="h-9 w-28 rounded-lg" />
            <Skeleton className="h-9 w-28 rounded-lg" />
          </div>
        </div>
      </div>

      <div className="hidden md:block">
        <div className="overflow-hidden rounded-xl border border-border-strong bg-card shadow-sm">
          <div className="border-b border-border-strong bg-muted/30 px-4 py-3">
            <div className="grid grid-cols-12 gap-4">
              <Skeleton className="col-span-2 h-3 w-14" />
              <Skeleton className="col-span-4 h-3 w-14" />
              <Skeleton className="col-span-2 h-3 w-14" />
              <Skeleton className="col-span-2 h-3 w-14" />
              <Skeleton className="col-span-2 h-3 w-14" />
            </div>
          </div>
          <ul className="divide-y divide-border-strong">
            {Array.from({ length: 5 }).map((_, i) => (
              <li key={i} className="px-4 py-4">
                <div className="grid grid-cols-12 items-center gap-4">
                  <Skeleton className="col-span-2 h-5 w-24" />
                  <div className="col-span-4 space-y-1.5">
                    <Skeleton className="h-4 w-full" />
                  </div>
                  <Skeleton className="col-span-2 h-5 w-20" />
                  <Skeleton className="col-span-2 h-5 w-16" />
                  <Skeleton className="col-span-2 h-3 w-24" />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <ul className="space-y-2 md:hidden">
        {Array.from({ length: 3 }).map((_, i) => (
          <li
            key={i}
            className="rounded-xl border border-border-strong bg-card p-4 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-3 w-12" />
            </div>
            <Skeleton className="mt-3 h-4 w-3/4" />
            <div className="mt-3 flex gap-1.5">
              <Skeleton className="h-5 w-16" />
              <Skeleton className="h-5 w-14" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
