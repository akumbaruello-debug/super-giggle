'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { MobileNav } from './MobileNav';
import { NotificationBell } from '@/components/NotificationBell';
import { UserMenu } from './UserMenu';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { LanguageToggle } from '@/components/LanguageToggle';
import { useLocale } from '@/lib/i18n/LocaleProvider';
import type { AuthUser } from '@/lib/permissions';
import type { NavSection } from './nav-config';

interface AppHeaderProps {
  user: AuthUser | null;
  userId: string | null;
  sections: NavSection[];
}

/** Static segment → contextual title key for the header's "where am I" line. */
const SECTION_TITLES: Array<{ match: (path: string) => boolean; titleKey: string }> = [
  { match: (p) => p === '/dashboard' || p.startsWith('/dashboard/'), titleKey: 'navigation.dashboard' },
  { match: (p) => p.startsWith('/admin/dashboard'), titleKey: 'navigation.adminOverview' },
  { match: (p) => p.startsWith('/admin/users'), titleKey: 'users.title' },
  { match: (p) => p.startsWith('/admin/divisions'), titleKey: 'divisions.title' },
  { match: (p) => p.startsWith('/admin/tickets'), titleKey: 'navigation.tickets' },
  { match: (p) => p.startsWith('/profile'), titleKey: 'navigation.profile' },
  { match: (p) => p.startsWith('/settings'), titleKey: 'navigation.settings' },
];

export function AppHeader({ user, userId, sections }: AppHeaderProps) {
  const pathname = usePathname();
  const { t } = useLocale();
  const section = SECTION_TITLES.find(({ match }) => match(pathname));

  return (
    <header className="app-header">
      <div className="header-main-left">
        {/* Brand lockup: IT Helpdesk [ADMIN] */}
        <div className="header-brand">
          <span className="brand-title">IT Helpdesk</span>
          {user?.role === 'ADMIN' && (
            <span className="admin-pill">Admin</span>
          )}
        </div>

        <span className="header-divider" aria-hidden="true" />

        {/* Contextual region: INTERNAL HELPDESK + page title, company logo aligned to title line */}
        <div className="header-context">
          <div className="flex items-center gap-2 min-w-0">
            <div className="min-w-0">
              <p className="header-eyebrow truncate">Internal Helpdesk</p>
              <p className="header-title">{section ? t(section.titleKey) : 'Welcome back'}</p>
            </div>
            <Link
              href="/"
              aria-label="IT Helpdesk — Perikanan Indonesia, home"
              className="relative ml-5 shrink-0 translate-y-px flex h-13.5 items-center"
            >
              <Image
                src="/company-logo.png"
                alt=""
                width={103}
                height={54}
                priority
                className="h-13 w-auto"
              />
            </Link>
          </div>
        </div>
      </div>

      <div className="header-actions">
        <MobileNav sections={sections} userRole={user?.role} />
        <ThemeToggle className="icon-btn" />
        <LanguageToggle />
        <NotificationBell userId={userId} />
        <UserMenu user={user} />
      </div>
    </header>
  );
}
