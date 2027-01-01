"use client";

import { LOCALE_FONTS } from "@/app/fonts";
import { LOCALE_NAMES, LOCALES, type Locale } from "@/config/locales";
import { getSceneHash } from "@/lib/storyPlace";

type LanguageSwitchProps = { current: Locale; label: string };

/**
 * These are plain links, not next/link: Next.js keeps the page you leave alive
 * in the background, and that would leave a second 3D scene running on the
 * graphics card. The scene is added to the address at the moment of the click,
 * so the other language opens where the visitor was.
 */
export function LanguageSwitch({ current, label }: LanguageSwitchProps) {
  return (
    <nav aria-label={label} className="flex">
      {LOCALE_NAMES.map((name) => (
        <a
          key={name}
          href={`/${name}`}
          lang={name}
          hrefLang={name}
          onClick={(event) => {
            event.currentTarget.hash = getSceneHash();
          }}
          aria-current={name === current ? "true" : undefined}
          className={`${LOCALE_FONTS[name]} px-2.5 py-3 font-sans text-foreground/60 transition-colors hover:text-foreground aria-[current]:text-foreground`}
        >
          <span className="minute-scale pb-1">{LOCALES[name].label}</span>
        </a>
      ))}
    </nav>
  );
}
