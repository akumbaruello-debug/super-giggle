'use client';

import { cn } from '@/lib/utils';

interface AppShellProps {
  sidebar: React.ReactNode;
  header: React.ReactNode;
  children: React.ReactNode;
}

export function AppShell({ sidebar, header, children }: AppShellProps) {
  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      {header}
      <div className="app-body">
        {sidebar}
        <div className="main-col">
          <main
            id="main-content"
            className={cn(
              'app-main',
              'mx-auto w-full max-w-[1280px]',
              'px-4 py-6 sm:px-5 lg:px-[20px]'
            )}
          >
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
