"use client";

import { useState } from "react";
import {
  LEATHER_SWATCH_URL,
  STRAP_COLORS,
  type StrapColor,
} from "@/config/scene";
import type { Dictionary } from "@/dictionaries/types";
import { changeStrap } from "@/lib/strapChange";

/** Light from above, over the grain of the leather. */
const LEATHER_IMAGE = `linear-gradient(rgb(255 255 255 / 0.22), transparent 45%, rgb(0 0 0 / 0.35)), url(${LEATHER_SWATCH_URL})`;

/** Hours and minutes on the ring around a button. */
const HOUR_TICKS = 12;
const MINUTE_TICKS = 60;

/**
 * A watch's minute track around a button. It opens clockwise while the mouse is
 * on the button and stays open around the chosen one: a thick line in the mask
 * is drawn around the circle and uncovers the ticks. `pathLength` makes one
 * dash and its gap exactly one tick.
 */
function MinuteTrack({ maskId }: { maskId: string }) {
  return (
    <svg
      viewBox="0 0 60 60"
      aria-hidden="true"
      className="pointer-events-none absolute -inset-2 -rotate-90 fill-none stroke-foreground"
    >
      <mask id={maskId}>
        <circle
          cx="30"
          cy="30"
          r="27"
          pathLength="1"
          strokeWidth="6"
          // A little over 1, so nothing shows at the start of the closed ring.
          className="stroke-white transition-[stroke-dashoffset] duration-600 ease-out [stroke-dasharray:1_2] [stroke-dashoffset:1.02] group-hover:[stroke-dashoffset:0] group-has-checked:[stroke-dashoffset:0] motion-reduce:transition-none"
        />
      </mask>
      <g mask={`url(#${maskId})`}>
        <circle
          cx="30"
          cy="30"
          r="26"
          pathLength={MINUTE_TICKS}
          strokeWidth="3"
          strokeDasharray="0.22 0.78"
          strokeOpacity="0.7"
        />
        <circle
          cx="30"
          cy="30"
          r="27"
          pathLength={HOUR_TICKS}
          strokeWidth="5"
          strokeDasharray="0.09 0.91"
        />
      </g>
    </svg>
  );
}

/** Round pieces of the strap's leather, with the name of the chosen one below. */
export function StrapPicker({ words }: { words: Dictionary["strap"] }) {
  const [chosen, setChosen] = useState<StrapColor>(STRAP_COLORS[0]);

  function choose(color: StrapColor) {
    setChosen(color);
    changeStrap(color);
  }

  return (
    <fieldset className="relative mt-4">
      <legend className="sr-only">{words.label}</legend>
      <div className="flex gap-4 max-xs:gap-3">
        {STRAP_COLORS.map((color) => (
          <label
            key={color.name}
            className="group cursor-pointer"
            title={words.colors[color.name]}
          >
            <input
              type="radio"
              name="strap"
              checked={color === chosen}
              onChange={() => choose(color)}
              className="peer sr-only"
            />
            {/* Only this inner part rises: the label stays in place, so the
                button cannot slip away from under the mouse. */}
            <span className="relative block size-11 rounded-full outline-offset-10 outline-foreground transition-transform duration-500 ease-out peer-focus-visible:outline-2 motion-safe:group-hover:-translate-y-1">
              {/* The text colour is the leather's, for the fill and the glow. */}
              <span
                className="relative block size-full overflow-hidden rounded-full bg-current bg-cover p-1 transition-shadow duration-500 [background-blend-mode:normal,overlay] group-hover:shadow-[0_0_22px_color-mix(in_srgb,currentColor,white_25%)] motion-reduce:transition-none"
                style={{ color: color.hex, backgroundImage: LEATHER_IMAGE }}
              >
                {/* The seam, in the colour of the strap's thread. */}
                <span
                  className="block size-full rounded-full border-[1.5px] border-dashed"
                  style={{ borderColor: color.thread }}
                />
                {/* Light that crosses the leather once. It also runs when the
                    colour is chosen, because a finger cannot hover. */}
                <span className="absolute -inset-1/5 -translate-x-full bg-linear-115 from-transparent from-25% via-foreground/30 to-transparent to-75% group-hover:translate-x-full group-hover:transition-transform group-hover:duration-800 group-has-checked:translate-x-full group-has-checked:transition-transform group-has-checked:duration-800 motion-reduce:hidden" />
              </span>
              {/* After the leather, so its glow does not dim the ticks. */}
              <MinuteTrack maskId={`minute-track-${color.name}`} />
            </span>
            <span className="sr-only">{words.colors[color.name]}</span>
          </label>
        ))}
      </div>
      {/* Outside the flow, so on phones the title stays clear of the watch. The
          radio buttons already tell screen readers the name. */}
      <div
        key={chosen.name}
        aria-hidden="true"
        className="absolute top-full mt-3 text-sm text-foreground/70 transition-opacity duration-500 motion-reduce:transition-none starting:opacity-0"
      >
        {words.colors[chosen.name]}
      </div>
    </fieldset>
  );
}
