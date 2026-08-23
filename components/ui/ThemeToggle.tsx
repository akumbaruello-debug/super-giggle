'use client';

import { Moon, Sun } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTheme } from '@/components/providers/ThemeProvider';

interface ThemeToggleProps {
  className?: string;
  variant?: 'icon' | 'floating';
}

export function ThemeToggle({ className, variant = 'icon' }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className={cn(variant === 'floating' && 'theme-toggle-floating', className)}
    >
      <span className="relative inline-flex h-[18px] w-[18px] items-center justify-center">
        <Sun
          className={cn(
            'absolute h-[18px] w-[18px] transition-all duration-300 ease-in-out',
            isDark ? 'rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100'
          )}
          aria-hidden="true"
        />
        <Moon
          className={cn(
            'absolute h-[18px] w-[18px] transition-all duration-300 ease-in-out',
            isDark ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0'
          )}
          aria-hidden="true"
        />
      </span>
    </button>
  );
}
