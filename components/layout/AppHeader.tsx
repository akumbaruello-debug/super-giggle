'use client';

import { MobileNav } from './MobileNav';
import { NotificationBell } from '@/components/NotificationBell';
import { UserMenu } from './UserMenu';
import type { AuthUser } from '@/lib/permissions';
import type { NavSection } from './nav-config';

interface AppHeaderProps {
  user: AuthUser | null;
  userId: string | null;
  sections: NavSection[];
}

export function AppHeader({ user, userId, sections }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border-strong bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/80 sm:px-6">
      <div className="flex items-center gap-3">
        <MobileNav sections={sections} userRole={user?.role} />
        <div className="hidden md:flex md:flex-col md:leading-tight">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            Internal Helpdesk
          </p>
          <p className="text-sm font-medium text-foreground">
            Welcome back
          </p>
        </div>
      </div>
      <div className="flex items-center gap-1 sm:gap-2">
        <NotificationBell userId={userId} />
        <UserMenu user={user} />
      </div>
    </header>
  );
}
