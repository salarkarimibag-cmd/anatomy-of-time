import { LOCALE_FONTS } from "@/app/fonts";
import { LOCALE_NAMES, LOCALES, type Locale } from "@/config/locales";

type LanguageSwitchProps = { current: Locale; label: string };

/**
 * Always in reach. These are plain links, not next/link: Next.js keeps the
 * page you leave alive in the background, and that would leave a second 3D
 * scene running on the graphics card.
 */
export function LanguageSwitch({ current, label }: LanguageSwitchProps) {
  return (
    <nav
      aria-label={label}
      className="fixed end-10 top-8 z-10 flex gap-5 text-sm lg:end-20"
    >
      {LOCALE_NAMES.map((name) => (
        <a
          key={name}
          href={`/${name}`}
          lang={name}
          hrefLang={name}
          aria-current={name === current ? "true" : undefined}
          className={`${LOCALE_FONTS[name]} font-sans text-foreground/60 underline-offset-8 hover:text-foreground aria-[current]:text-foreground aria-[current]:underline`}
        >
          {LOCALES[name].label}
        </a>
      ))}
    </nav>
  );
}
