'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { iconMap } from './NavIcons';
import type { NavItem } from './nav-config';

export function isRouteActive(href: string, pathname: string, exactMatch: boolean): boolean {
  if (exactMatch) {
    return pathname === href;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

interface NavItemProps {
  item: NavItem;
}

export function AppNavItem({ item }: NavItemProps) {
  const pathname = usePathname();
  const isActive = isRouteActive(item.href, pathname, Boolean(item.exactMatch));
  const Icon = iconMap[item.icon];

  return (
    <Link
      href={item.href}
      className={cn(
        'group relative flex items-center gap-2.5 rounded-md border border-transparent px-3 py-2 text-[13px] font-medium leading-none transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background',
        isActive
          ? 'border-primary/15 bg-primary/10 text-primary shadow-[inset_0_0_0_1px_rgba(29,78,220,0.06)]'
          : 'text-muted-foreground hover:bg-white hover:text-foreground'
      )}
      aria-current={isActive ? 'page' : undefined}
    >
      {isActive && (
        <span
          aria-hidden
          className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-primary"
        />
      )}
      <Icon
        className={cn(
          'h-[16px] w-[16px] shrink-0 transition-colors',
          isActive
            ? 'text-primary'
            : 'text-muted-foreground/80 group-hover:text-foreground'
        )}
        strokeWidth={isActive ? 2.25 : 2}
      />
      <span className="truncate">{item.title}</span>
    </Link>
  );
}
