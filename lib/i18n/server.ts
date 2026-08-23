import { getLocale } from './getLocale';
import { createTranslator, type Translator } from './dictionaries';

/** Server-component helper: `const { t, locale } = await getServerT();` */
export async function getServerT(): Promise<{ locale: string; t: Translator }> {
  const locale = await getLocale();
  return { locale, t: createTranslator(locale) };
}
