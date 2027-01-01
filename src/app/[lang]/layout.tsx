import type { Metadata, Viewport } from "next";
import "lenis/dist/lenis.css";
import "../globals.css";
import { LOCALE_FONTS } from "../fonts";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { SoundSwitch } from "@/components/SoundSwitch";
import { DEFAULT_LOCALE, LOCALE_NAMES, LOCALES } from "@/config/locales";
import { STRAP_COLORS } from "@/config/scene";
import { SITE_NAME, SITE_URL, SOCIAL_IMAGE_SIZE } from "@/config/site";
import { getDictionary, getLocale } from "@/dictionaries";

export function generateStaticParams() {
  return LOCALE_NAMES.map((lang) => ({ lang }));
}

/** Colours the browser's own bar on phones. Another strap changes it. */
export const viewport: Viewport = { themeColor: STRAP_COLORS[0].wall };

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const { metadata } = await getDictionary();
  const { title, description, imageAlt } = metadata;

  return {
    metadataBase: SITE_URL,
    title,
    description,
    alternates: {
      canonical: `/${locale}`,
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
  const { languages, sound } = await getDictionary();

  return (
    <html
      lang={locale}
      dir={LOCALES[locale].direction}
      className={LOCALE_FONTS[locale]}
    >
      <body className="bg-background font-light text-foreground antialiased">
        {/* Always in reach. On a phone the watch can pass behind it, so the
            letters turn dark over a light dial. */}
        <div className="fixed end-7.5 top-5 z-10 flex gap-2 text-sm lg:end-17.5 portrait:mix-blend-difference phone-sideways:mix-blend-difference">
          <SoundSwitch label={sound} />
          <span
            aria-hidden="true"
            className="mt-4 h-3.5 w-px bg-foreground/30"
          />
          <LanguageSwitch current={locale} label={languages} />
        </div>
        {children}
      </body>
    </html>
  );
}
