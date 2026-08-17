'use client';

import { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { Menu } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Sheet, SheetTrigger, SheetContent } from '@/components/ui/Sheet';
import { ScrollArea } from '@/components/ui/ScrollArea';
import { AppNavItem } from './NavItem';
import { AppSidebarHeader } from './AppSidebarHeader';
import type { NavSection } from './nav-config';

export interface MobileNavProps {
  sections: NavSection[];
  userRole?: 'ADMIN' | 'USER';
}

export function MobileNav({ sections, userRole }: MobileNavProps) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const prevPath = useRef(pathname);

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
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
