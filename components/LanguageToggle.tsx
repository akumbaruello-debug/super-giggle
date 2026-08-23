'use client';

import { cn } from '@/lib/utils';
import { useLocale } from '@/lib/i18n/LocaleProvider';
import { LOCALES, type Locale } from '@/lib/i18n/config';

/**
 * Compact EN | ID switcher styled after the header's existing icon buttons
 * (.icon-btn): same 40px height, radius, hover tint, and focus ring. The
 * active language is indicated with the primary color; no new design system.
 */
export function LanguageToggle({ className }: { className?: string }) {
  const { locale, setLocale } = useLocale();

  return (
    <div
      role="group"
      aria-label="Language"
      title="Language"
      className={cn(
        'inline-flex h-10 items-center gap-0.5 rounded-lg px-1.5 text-xs font-semibold select-none',
        'text-muted-foreground',
        className,
      )}
    >
      {LOCALES.map((code: Locale, index) => (
        <span key={code} className="inline-flex items-center">
          {index > 0 && (
            <span
              aria-hidden="true"
              className="mx-0.5 h-4 w-px bg-[var(--border-strong)] opacity-70"
            />
          )}
          <button
            type="button"
            onClick={() => setLocale(code)}
            aria-pressed={locale === code}
            aria-current={locale === code ? 'true' : undefined}
            className={cn(
              'rounded-md px-1.5 py-1 transition-colors duration-150',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
              locale === code
                ? 'text-primary'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {code === 'en' ? 'EN' : 'ID'}
          </button>
        </span>
      ))}
    </div>
  );
}
