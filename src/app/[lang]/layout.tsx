import type { Metadata } from "next";
import "lenis/dist/lenis.css";
import "../globals.css";
import { LOCALE_FONTS } from "../fonts";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { DEFAULT_LOCALE, LOCALE_NAMES, LOCALES } from "@/config/locales";
import { getDictionary, getLocale } from "@/dictionaries";

export function generateStaticParams() {
  return LOCALE_NAMES.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const { metadata } = await getDictionary();
  return {
    ...metadata,
    alternates: {
      languages: {
        ...Object.fromEntries(LOCALE_NAMES.map((name) => [name, `/${name}`])),
        "x-default": `/${DEFAULT_LOCALE}`,
      },
    },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await getLocale();
  const { languages } = await getDictionary();

  return (
    <html
      lang={locale}
      dir={LOCALES[locale].direction}
      className={LOCALE_FONTS[locale]}
    >
      <body className="bg-background font-light text-foreground antialiased">
        <LanguageSwitch current={locale} label={languages} />
        {children}
      </body>
    </html>
  );
}
