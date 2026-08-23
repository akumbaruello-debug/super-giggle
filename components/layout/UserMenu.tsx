'use client';

import Link from 'next/link';
import { useState, useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Settings,
  User,
  LogOut,
  ChevronDown,
} from 'lucide-react';
import type { AuthUser } from '@/lib/permissions';

interface UserMenuProps {
  user: AuthUser | null;
}

export function UserMenu({ user }: UserMenuProps) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (
        open &&
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, [open]);

  useEffect(() => {
    const onKeydown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    if (open) {
      document.addEventListener('keydown', onKeydown);
      return () => document.removeEventListener('keydown', onKeydown);
    }
  }, [open]);

  if (!user) return null;

  const initials = (user.full_name || user.email || '?')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const items = [
    { label: 'Profile', href: '/profile', icon: User },
    { label: 'Settings', href: '/settings', icon: Settings },
    ...(user.role === 'ADMIN'
      ? [{ label: 'Admin Dashboard', href: '/admin/dashboard', icon: LayoutDashboard }]
      : [{ label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard }]),
    { label: 'Logout', href: '/logout', icon: LogOut },
  ];

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        id="user-menu-button"
        className="user-menu-btn"
        onClick={() => setOpen(!open)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="User menu"
      >
        <span className="avatar-sm-style">{initials}</span>
        <span className="user-name hidden max-w-[120px] truncate md:inline-block">
          {user.full_name || user.email}
        </span>
        <ChevronDown className="h-4 w-4 opacity-50" />
      </button>

      <div
        ref={menuRef}
        role="menu"
        aria-orientation="vertical"
        aria-labelledby="user-menu-button"
        className={cn(
          'absolute top-full right-0 z-40 mt-1 w-48 origin-top-right rounded-md border bg-popover text-popover-foreground shadow-lg',
          'transition-opacity duration-150 ease-in-out',
          open ? 'scale-100 opacity-100' : 'pointer-events-none scale-95 opacity-0'
        )}
      >
        <div className="py-1">
          {items.map(({ label, href, icon: Icon }) => (
            <Link
              key={label}
              href={href}
              role="menuitem"
              className="menu-item flex items-center gap-2 px-3 py-2 text-sm hover:bg-menu-item-hover-bg hover:text-accent-foreground focus:bg-menu-item-hover-bg focus:text-accent-foreground focus:outline-none"
              onClick={() => setOpen(false)}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
