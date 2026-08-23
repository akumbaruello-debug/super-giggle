import type { Locale } from './config';
import en from '../../messages/en.json';
import id from '../../messages/id.json';

export type Dictionary = typeof en;

const dictionaries: Record<Locale, Dictionary> = { en, id };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale] ?? dictionaries.en;
}

export type Translator = (
  key: string,
  params?: Record<string, string | number>,
) => string;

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

function interpolate(
  template: string,
  params?: Record<string, string | number>,
): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

/** Server-side translator. Falls back to English for missing keys. */
export function createTranslator(locale: Locale): Translator {
  const dict = getDictionary(locale);
  return (key, params) => {
    const value = resolveKey(dict, key);
    if (typeof value === 'string') return interpolate(value, params);
    const fallback = resolveKey(dictionaries.en, key);
    if (typeof fallback === 'string') return interpolate(fallback, params);
    return key;
  };
}
