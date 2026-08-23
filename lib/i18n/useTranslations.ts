'use client';

import { useLocale } from './LocaleProvider';

/**
 * Client-side translation hook. Returns the `t(key, params?)` function bound
 * to the active locale. For server components, pass the dictionary directly
 * via getDictionary(getLocale()) instead.
 */
export function useTranslations() {
  return useLocale();
}
