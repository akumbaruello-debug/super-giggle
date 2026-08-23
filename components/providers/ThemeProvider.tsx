'use client';

import {
  createContext,
  useCallback,
  useContext,
  useSyncExternalStore,
} from 'react';

export type Theme = 'light' | 'dark';

interface ThemeContextValue {
  theme: Theme | undefined;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: undefined,
  toggleTheme: () => {},
});

const STORAGE_KEY = 'theme';
const CLASS_FILTER: MutationObserverInit = {
  attributes: true,
  attributeFilter: ['class'],
};

function subscribe(onStoreChange: () => void) {
  // The <html> class is the source of truth — observe it so every consumer
  // re-renders when any code (including this provider or the early script)
  // flips the theme.
  const observer = new MutationObserver(onStoreChange);
  observer.observe(document.documentElement, CLASS_FILTER);
  return () => observer.disconnect();
}

function getSnapshot(): Theme {
  return document.documentElement.classList.contains('dark')
    ? 'dark'
    : 'light';
}

// Server has no DOM — render as light during SSR/hydration, then sync.
function getServerSnapshot(): Theme {
  return 'light';
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const toggleTheme = useCallback(() => {
    const next: Theme = document.documentElement.classList.contains('dark')
      ? 'light'
      : 'dark';
    const root = document.documentElement;
    if (next === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.add('light');
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // storage unavailable (private mode etc.) — theme still applies for session
    }
    // MutationObserver in subscribe() triggers the re-render.
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
