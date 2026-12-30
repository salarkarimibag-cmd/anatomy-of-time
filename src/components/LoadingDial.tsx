"use client";

import type { CSSProperties } from "react";
import type { Locale } from "@/config/locales";
import { SHOTS } from "@/config/scene";
import type { Dictionary } from "@/dictionaries/types";
import { useLoadState } from "@/lib/loadState";
import { DialMarks } from "./DialMarks";

/** The first shot moves the watch away from the text; the dial waits there. */
const POSITION = {
  "--dial-start": `${(0.5 + SHOTS.landscape.hero.shift) * 100}%`,
  "--dial-top": `${(0.5 - SHOTS.portrait.hero.lift) * 100}svh`,
} as CSSProperties;

type LoadingDialProps = { locale: Locale; words: Dictionary["loading"] };

/** A line-drawn dial in the watch's place: its marks light up as it loads. */
export function LoadingDial({ locale, words }: LoadingDialProps) {
  const { status, progress } = useLoadState();
  const percent = new Intl.NumberFormat(locale, { style: "percent" });

  return (
    <div
      style={POSITION}
      className={`pointer-events-none fixed start-(--dial-start) top-1/2 grid size-[min(56vh,28vw)] portrait:start-1/2 portrait:top-(--dial-top) portrait:size-[min(40svh,64vw)] -translate-y-1/2 place-items-center text-center transition-[opacity,visibility] duration-700 motion-reduce:transition-none ltr:-translate-x-1/2 rtl:translate-x-1/2 ${
        status === "ready" ? "invisible opacity-0" : ""
      }`}
    >
      <DialMarks lit={progress} className="absolute inset-0" />
      {status === "failed" ? (
        <div role="alert" className="flex max-w-56 flex-col items-center gap-4">
          <p className="text-foreground/70">{words.failed}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="pointer-events-auto cursor-pointer underline underline-offset-8"
          >
            {words.retry}
          </button>
        </div>
      ) : (
        <div
          role="progressbar"
          aria-label={words.label}
          aria-valuenow={Math.round(progress * 100)}
          className="font-display text-3xl tabular-nums text-foreground/80"
        >
          {percent.format(progress)}
        </div>
      )}
    </div>
  );
}
