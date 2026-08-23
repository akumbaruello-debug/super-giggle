'use client';

import { ScrollArea } from '@/components/ui/ScrollArea';
import { AppNavItem } from './NavItem';
import { useLocale } from '@/lib/i18n/LocaleProvider';
import type { NavSection } from './nav-config';

// Maps static English nav titles to translation keys; config shape unchanged.
const NAV_TITLE_KEYS: Record<string, string> = {
  Dashboard: 'navigation.dashboard',
  'My Tickets': 'navigation.myTickets',
  'Admin Overview': 'navigation.adminOverview',
  Users: 'navigation.users',
  Divisions: 'navigation.divisions',
  Tickets: 'navigation.tickets',
  Logout: 'navigation.logout',
};

interface AppSidebarProps {
  sections: NavSection[];
  userRole?: 'ADMIN' | 'USER';
}

export function AppSidebar({ sections, userRole }: AppSidebarProps) {
  const { t } = useLocale();
  return (
    <aside className="sidebar">
      <ScrollArea className="sidebar-nav">
        <nav className="flex flex-col">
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
      <div className="sidebar-footer">
        v1.0 · Internal use only
      </div>
    </aside>
  );
}
