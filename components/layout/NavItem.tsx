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
        'nav-item',
        isActive ? 'active' : '',
      )}
      aria-current={isActive ? 'page' : undefined}
    >
      <Icon
        className={cn(
          'nav-icon',
          isActive ? 'active' : '',
        )}
        strokeWidth={isActive ? 2.25 : 2}
      />
      <span className="truncate">{item.title}</span>
    </Link>
  );
}
