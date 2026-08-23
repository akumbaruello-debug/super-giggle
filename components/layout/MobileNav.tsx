'use client';

import { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { Menu } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Sheet, SheetTrigger, SheetContent } from '@/components/ui/Sheet';
import { ScrollArea } from '@/components/ui/ScrollArea';
import { AppNavItem } from './NavItem';
import { AppSidebarHeader } from './AppSidebarHeader';
import { useLocale } from '@/lib/i18n/LocaleProvider';
import type { NavSection } from './nav-config';

// Same mapping as AppSidebar — keep both in sync if nav titles change.
const NAV_TITLE_KEYS: Record<string, string> = {
  Dashboard: 'navigation.dashboard',
  'My Tickets': 'navigation.myTickets',
  'Admin Overview': 'navigation.adminOverview',
  Users: 'navigation.users',
  Divisions: 'navigation.divisions',
  Tickets: 'navigation.tickets',
  Logout: 'navigation.logout',
};

export interface MobileNavProps {
  sections: NavSection[];
  userRole?: 'ADMIN' | 'USER';
}

export function MobileNav({ sections, userRole }: MobileNavProps) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const prevPath = useRef(pathname);
  const { t } = useLocale();

  useEffect(() => {
    if (pathname !== prevPath.current) {
      prevPath.current = pathname;
      setOpen(false);
    }
  }, [pathname]);

  useEffect(() => {
    const onKeydown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    if (open) {
      document.addEventListener('keydown', onKeydown);
      return () => document.removeEventListener('keydown', onKeydown);
    }
  }, [open]);

  return (
    <div className="md:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Toggle navigation menu"
            aria-expanded={open}
          >
            <Menu className="h-5 w-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-[260px] gap-0 bg-muted/40 p-0">
          <div className="flex h-full flex-col">
            <AppSidebarHeader userRole={userRole} />
            <ScrollArea className="flex-1">
              <nav className="sidebar-nav">
                {sections.map((section, idx) => (
                  <div key={idx} className="nav-section">
                    {section.label && (
                      <span className="nav-section-label">{section.label}</span>
                    )}
                    {section.items.map((item) => {
                      if (item.adminOnly && userRole !== 'ADMIN') return null;
                      const key = NAV_TITLE_KEYS[item.title];
                      return (
                        <AppNavItem
                          key={item.href}
                          item={key ? { ...item, title: t(key) } : item}
                        />
                      );
                    })}
                  </div>
                ))}
              </nav>
            </ScrollArea>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
