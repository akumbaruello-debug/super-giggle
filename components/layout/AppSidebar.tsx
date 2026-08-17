'use client';

import { ScrollArea } from '@/components/ui/ScrollArea';
import { AppNavItem } from './NavItem';
import { AppSidebarHeader } from './AppSidebarHeader';
import type { NavSection } from './nav-config';

interface AppSidebarProps {
  sections: NavSection[];
  userRole?: 'ADMIN' | 'USER';
}

export function AppSidebar({ sections, userRole }: AppSidebarProps) {
  return (
    <aside className="hidden w-[248px] shrink-0 border-r border-border-strong surface-subtle md:flex md:flex-col">
      <AppSidebarHeader userRole={userRole} />
      <ScrollArea className="flex-1">
        <nav className="flex flex-col gap-7 px-3 py-5">
          {sections.map((section, idx) => (
            <div key={idx} className="flex flex-col gap-1">
              {section.label && (
                <span className="px-3 pb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground/70">
                  {section.label}
                </span>
              )}
              {section.items.map((item) => {
                if (item.adminOnly && userRole !== 'ADMIN') return null;
                return <AppNavItem key={item.href} item={item} />;
              })}
            </div>
          ))}
        </nav>
      </ScrollArea>
      <div className="border-t border-border-strong px-5 py-3">
        <p className="text-[11px] text-muted-foreground/80">
          v1.0 &middot; Internal use only
        </p>
      </div>
    </aside>
  );
}
