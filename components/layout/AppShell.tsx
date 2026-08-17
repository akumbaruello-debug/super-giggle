'use client';

import { cn } from '@/lib/utils';

interface AppShellProps {
  sidebar: React.ReactNode;
  header: React.ReactNode;
  children: React.ReactNode;
}

export function AppShell({ sidebar, header, children }: AppShellProps) {
  return (
    <div className="flex min-h-screen surface-canvas text-foreground">
      {sidebar}
      <div className="flex min-w-0 flex-1 flex-col">
        {header}
        <main
          className={cn(
            'flex-1 overflow-y-auto',
            'mx-auto w-full max-w-[1280px]',
            'px-5 py-6 md:px-10 md:py-8'
          )}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
