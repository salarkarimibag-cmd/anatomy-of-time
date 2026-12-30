import type { Metadata } from "next";
import "lenis/dist/lenis.css";
import "../globals.css";
import { LOCALE_FONTS } from "../fonts";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { DEFAULT_LOCALE, LOCALE_NAMES, LOCALES } from "@/config/locales";
import { SITE_NAME, SITE_URL, SOCIAL_IMAGE_SIZE } from "@/config/site";
import { getDictionary, getLocale } from "@/dictionaries";

export function generateStaticParams() {
  return LOCALE_NAMES.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const { metadata } = await getDictionary();
  const { title, description, imageAlt } = metadata;

  return {
    metadataBase: SITE_URL,
    title,
    description,
    alternates: {
      languages: {
        ...Object.fromEntries(LOCALE_NAMES.map((name) => [name, `/${name}`])),
        "x-default": `/${DEFAULT_LOCALE}`,
      },
    },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: LOCALES[locale].openGraph,
      url: `/${locale}`,
      title,
      description,
      images: {
        url: `/social/${locale}.jpg`,
        ...SOCIAL_IMAGE_SIZE,
        alt: imageAlt,
      },
    },
    twitter: { card: "summary_large_image" },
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
