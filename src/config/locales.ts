/**
 * `label` is each language's own name, so its speakers can recognise it.
 * `openGraph` is the language code that social networks expect.
 */
export const LOCALES = {
  en: { label: "English", direction: "ltr", openGraph: "en_US" },
  fa: { label: "فارسی", direction: "rtl", openGraph: "fa_IR" },
} as const;

export type Locale = keyof typeof LOCALES;
export type Direction = (typeof LOCALES)[Locale]["direction"];

export const LOCALE_NAMES = Object.keys(LOCALES) as Locale[];
export const DEFAULT_LOCALE: Locale = "en";

export function isLocale(value: string): value is Locale {
  return Object.hasOwn(LOCALES, value);
}
