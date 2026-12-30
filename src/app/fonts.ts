import {
  Estedad,
  Gilda_Display,
  Jost,
  Noto_Naskh_Arabic,
} from "next/font/google";
import type { Locale } from "@/config/locales";

/*
 * Both languages fill the same two CSS variables, so components only choose
 * between a title and a text font. `preload` is off because the languages share
 * a layout: with it on, each page would also fetch the other language's fonts.
 */
const englishTitle = Gilda_Display({
  weight: "400",
  variable: "--font-title",
  preload: false,
});
const englishText = Jost({ variable: "--font-text", preload: false });
const persianTitle = Noto_Naskh_Arabic({
  variable: "--font-title",
  preload: false,
});
const persianText = Estedad({
  variable: "--font-text",
  preload: false,
  // Next.js has no size data for Estedad, so it cannot adjust a fallback font.
  adjustFontFallback: false,
});

/** Class names that set the font variables for each language. */
export const LOCALE_FONTS: Record<Locale, string> = {
  en: `${englishTitle.variable} ${englishText.variable}`,
  fa: `${persianTitle.variable} ${persianText.variable}`,
};
