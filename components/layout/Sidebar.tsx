'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface SidebarItem {
  label: string;
  href: string;
  icon?: React.ReactNode;
}

interface SidebarProps {
  items: SidebarItem[];
  isOpen?: boolean;
  onToggle?: () => void;
}

const Sidebar = ({ items, isOpen = true }: SidebarProps) => {
  const pathname = usePathname();

  return (
    <aside
      className={`${
        isOpen ? 'w-64' : 'w-20'
      } flex-shrink-0 border-r bg-background transition-all duration-300 ease-in-out`}
    >
      <div className="flex h-16 items-center px-6 border-b">
        {isOpen && <span className="text-lg font-semibold">Ticketing</span>}
      </div>
      <nav className="p-4 space-y-2">
        {items.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-accent text-accent-foreground'
                  : 'text-foreground hover:bg-accent hover:text-accent-foreground'
              }`}
            >
              {item.icon && <span className={isOpen ? '' : 'mx-auto'}>{item.icon}</span>}
              {isOpen && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
};

export { Sidebar };
