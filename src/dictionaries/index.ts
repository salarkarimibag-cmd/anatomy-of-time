import { lang } from "next/root-params";
import { notFound } from "next/navigation";
import { isLocale, type Locale } from "@/config/locales";
import { en } from "./en";
import { fa } from "./fa";
import type { Dictionary } from "./types";

const DICTIONARIES: Record<Locale, Dictionary> = { en, fa };

/** The language in the address, such as `fa` in `/fa`. */
export async function getLocale(): Promise<Locale> {
  const locale = await lang();
  if (!locale || !isLocale(locale)) notFound();
  return locale;
}

export async function getDictionary(): Promise<Dictionary> {
  return DICTIONARIES[await getLocale()];
}
