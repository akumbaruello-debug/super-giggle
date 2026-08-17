import Link from 'next/link';
import { LifeBuoy } from 'lucide-react';

interface AppSidebarHeaderProps {
  userRole?: 'ADMIN' | 'USER';
}

export function AppSidebarHeader({ userRole }: AppSidebarHeaderProps) {
  return (
    <div className="flex h-16 items-center gap-3 border-b border-border-strong bg-card px-5">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/20">
        <LifeBuoy className="h-[18px] w-[18px]" strokeWidth={2} />
      </div>
      <div className="min-w-0 flex-1 leading-tight">
        <Link
          href="/"
          className="block text-[15px] font-semibold tracking-tight text-foreground"
        >
          IT Helpdesk
        </Link>
        <p className="truncate text-xs text-muted-foreground">
          Perikanan Indonesia
        </p>
      </div>
      {userRole === 'ADMIN' && (
        <span className="inline-flex items-center rounded-full bg-info-bg px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-info-fg">
          Admin
        </span>
      )}
    </div>
  );
}
