import { createBrowserClient } from '@supabase/ssr';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey, {
  cookies: {
    getAll: () => {
      if (typeof document === 'undefined') return [];
      const cookies: { name: string; value: string }[] = [];
      document.cookie.split(';').forEach((c) => {
        const trimmed = c.trim();
        const idx = trimmed.indexOf('=');
        if (idx > 0) {
          cookies.push({ name: trimmed.slice(0, idx), value: trimmed.slice(idx + 1) });
        }
      });
      return cookies;
    },
    setAll: (cookiesToSet) => {
      if (typeof document === 'undefined') return;
      cookiesToSet.forEach(({ name, value, options }) => {
        const opts = [
          `path=${options?.path ?? '/'}`,
          options?.sameSite ? `samesite=${options.sameSite}` : 'samesite=lax',
          options?.secure ? 'secure' : '',
        ]
          .filter(Boolean)
          .join(';');
        document.cookie = `${name}=${value}; ${opts}`;
      });
    },
  },
});
