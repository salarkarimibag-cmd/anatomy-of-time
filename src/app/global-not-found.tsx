import type { Metadata, Viewport } from "next";
import "./globals.css";
import { LOCALE_FONTS } from "./fonts";
import { DialMarks } from "@/components/DialMarks";
import { DEFAULT_LOCALE, LOCALE_NAMES, LOCALES } from "@/config/locales";
import { STRAP_COLORS } from "@/config/scene";
import { en } from "@/dictionaries/en";
import { fa } from "@/dictionaries/fa";

const DICTIONARIES = { en, fa };

/** The hands stand at 4:04. In degrees, clockwise from 12. */
const HOUR_ANGLE = 122;
const MINUTE_ANGLE = 24;

export const metadata: Metadata = {
  title: `404 · ${DICTIONARIES[DEFAULT_LOCALE].metadata.title}`,
};

export const viewport: Viewport = { themeColor: STRAP_COLORS[0].wall };

/** An unknown address has no language, so the page speaks both. */
export default function GlobalNotFound() {
  return (
    <html lang={DEFAULT_LOCALE} className={LOCALE_FONTS[DEFAULT_LOCALE]}>
      <body className="bg-background font-light text-foreground antialiased">
        <main className="flex min-h-screen flex-col items-center justify-center gap-16 px-10 py-16">
          <h1 className="sr-only">404</h1>
          <DialMarks lit={1} className="size-64">
            <line y1={8} y2={-48} strokeWidth={2} transform={`rotate(${HOUR_ANGLE})`} />
            <line y1={8} y2={-76} strokeWidth={1.2} transform={`rotate(${MINUTE_ANGLE})`} />
          </DialMarks>
          <div className="grid gap-12 sm:grid-cols-2 sm:gap-24">
            {LOCALE_NAMES.map((name) => {
              const { title, text, home } = DICTIONARIES[name].notFound;
              return (
                <section
                  key={name}
                  lang={name}
                  dir={LOCALES[name].direction}
                  className={`${LOCALE_FONTS[name]} flex flex-col gap-3 font-sans`}
                >
                  <h2 className="font-display text-3xl font-normal">{title}</h2>
                  <p className="text-foreground/70">{text}</p>
                  <p>
                    <a
                      href={`/${name}`}
                      className="underline underline-offset-8"
                    >
                      {home}
                    </a>
                  </p>
                </section>
              );
            })}
          </div>
        </main>
      </body>
    </html>
  );
}
