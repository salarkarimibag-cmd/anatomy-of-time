import type { MetadataRoute } from "next";
import { LOCALE_NAMES } from "@/config/locales";
import { SITE_URL } from "@/config/site";

/** One page per language, each with links to the same page in the others. */
export default function sitemap(): MetadataRoute.Sitemap {
  const languages = Object.fromEntries(
    LOCALE_NAMES.map((name) => [name, new URL(`/${name}`, SITE_URL).href]),
  );
  return Object.values(languages).map((url) => ({
    url,
    alternates: { languages },
  }));
}
