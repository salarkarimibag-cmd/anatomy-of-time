import { LOCALE_FONTS } from "@/app/fonts";
import { LOCALE_NAMES, LOCALES, type Locale } from "@/config/locales";

type LanguageSwitchProps = { current: Locale; label: string };

/**
 * Always in reach. On a phone the watch can pass behind it, so the letters
 * turn dark over a light dial.
 *
 * These are plain links, not next/link: Next.js keeps the page you leave alive
 * in the background, and that would leave a second 3D scene running on the
 * graphics card.
 */
export function LanguageSwitch({ current, label }: LanguageSwitchProps) {
  return (
    <nav
      aria-label={label}
      className="fixed end-7.5 top-5 z-10 flex text-sm lg:end-17.5 portrait:mix-blend-difference phone-sideways:mix-blend-difference"
    >
      {LOCALE_NAMES.map((name) => (
        <a
          key={name}
          href={`/${name}`}
          lang={name}
          hrefLang={name}
          aria-current={name === current ? "true" : undefined}
          className={`${LOCALE_FONTS[name]} px-2.5 py-3 font-sans text-foreground/60 transition-colors hover:text-foreground aria-[current]:text-foreground`}
        >
          <span className="minute-scale pb-1">{LOCALES[name].label}</span>
        </a>
      ))}
    </nav>
  );
}
