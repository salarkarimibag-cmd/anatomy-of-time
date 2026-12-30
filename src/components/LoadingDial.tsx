"use client";

import type { Locale } from "@/config/locales";
import { SHOTS } from "@/config/scene";
import type { Dictionary } from "@/dictionaries/types";
import { useLoadState } from "@/lib/loadState";

const MINUTES = 60;
const MINUTES_PER_HOUR_MARK = 5;
const DEGREES_PER_MINUTE = 360 / MINUTES;

/** The dial's drawing is 200 units wide, with its centre at 0. */
const VIEW_BOX = "-100 -100 200 200";
const OUTER_RADIUS = 98;
const MINUTE_LENGTH = 5;
const HOUR_LENGTH = 11;

/** The first shot moves the watch away from the text; the dial waits there. */
const POSITION = `${(0.5 + SHOTS.hero.shift) * 100}%`;

type LoadingDialProps = { locale: Locale; words: Dictionary["loading"] };

/** A line-drawn dial in the watch's place: its marks light up as it loads. */
export function LoadingDial({ locale, words }: LoadingDialProps) {
  const { status, progress } = useLoadState();
  const percent = new Intl.NumberFormat(locale, { style: "percent" });

  return (
    <div
      style={{ insetInlineStart: POSITION }}
      className={`pointer-events-none fixed top-1/2 grid size-[56vh] -translate-y-1/2 place-items-center text-center transition-[opacity,visibility] duration-700 motion-reduce:transition-none ltr:-translate-x-1/2 rtl:translate-x-1/2 ${
        status === "ready" ? "invisible opacity-0" : ""
      }`}
    >
      <svg viewBox={VIEW_BOX} aria-hidden="true" className="absolute inset-0">
        {Array.from({ length: MINUTES }, (_, minute) => {
          const isHour = minute % MINUTES_PER_HOUR_MARK === 0;
          const isLit = minute < progress * MINUTES;
          return (
            <line
              key={minute}
              y1={-OUTER_RADIUS}
              y2={-OUTER_RADIUS + (isHour ? HOUR_LENGTH : MINUTE_LENGTH)}
              transform={`rotate(${minute * DEGREES_PER_MINUTE})`}
              strokeWidth={isHour ? 1 : 0.5}
              className={`stroke-foreground transition-opacity duration-500 motion-reduce:transition-none ${
                isLit ? "opacity-90" : "opacity-20"
              }`}
            />
          );
        })}
      </svg>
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
