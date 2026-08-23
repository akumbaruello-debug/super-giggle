'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from 'react';
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, type Locale } from './config';
import { getDictionary, type Dictionary } from './dictionaries';

interface LocaleContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const LocaleContext = createContext<LocaleContextValue>({
  locale: DEFAULT_LOCALE,
  setLocale: () => {},
  t: (key) => key,
});

// The cookie is the source of truth. Observing document cookies lets every
// consumer re-render when the toggle updates the cookie.
const COOKIE_PREFIX = `${LOCALE_COOKIE}=`;

function readCookieLocale(): string | undefined {
  const match = document.cookie
    .split('; ')
    .find((entry) => entry.startsWith(COOKIE_PREFIX));
  return match?.slice(COOKIE_PREFIX.length);
}

function subscribe(onStoreChange: () => void) {
  let lastValue = readCookieLocale();
  const CHECK_INTERVAL_MS = 300;
  // Cookie changes are not observable via events; poll cheaply and notify on change.
  const interval = setInterval(() => {
    const value = readCookieLocale();
    if (value !== lastValue) {
      lastValue = value;
      onStoreChange();
    }
  }, CHECK_INTERVAL_MS);
  return () => clearInterval(interval);
}

function getSnapshot(): Locale {
  const value = readCookieLocale();
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

function getServerSnapshot(): Locale {
  return DEFAULT_LOCALE;
}

function resolveKey(dict: unknown, key: string): unknown {
  const segments = key.split('.');
  let current: unknown = dict;
  for (const segment of segments) {
    if (current && typeof current === 'object' && segment in (current as Record<string, unknown>)) {
      current = (current as Record<string, unknown>)[segment];
    } else {
      return undefined;
    }
  }
  return current;
}

function interpolate(template: string, params?: Record<string, string | number>): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

export function LocaleProvider({
  initialLocale = DEFAULT_LOCALE,
  children,
}: {
  initialLocale?: Locale;
  children: React.ReactNode;
}) {
  const cookieLocale = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const locale = cookieLocale ?? initialLocale;
  const dict = useMemo(() => getDictionary(locale), [locale]);

  const setLocale = useCallback((next: Locale) => {
    // Dedicated preference cookie only — never touches auth/session cookies.
    document.cookie = `${LOCALE_COOKIE}=${next}; Path=/; Max-Age=31536000; SameSite=Lax`;
    document.documentElement.lang = next;
    try {
      localStorage.setItem('locale', next);
    } catch {
      // storage unavailable — cookie still applies
    }
  }, []);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>) => {
      const value = resolveKey(dict, key);
      if (typeof value === 'string') return interpolate(value, params);
      // Fallback to English dictionary so missing keys never render raw keys in ID mode.
      const fallback = resolveKey(getDictionary('en'), key);
      if (typeof fallback === 'string') return interpolate(fallback, params);
      return key;
    },
    [dict],
  );

  return (
    <LocaleContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  return useContext(LocaleContext);
}
