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
      <div className="flex gap-3">
        {STRAP_COLORS.map((color) => (
          <label
            key={color.name}
            className="cursor-pointer"
            title={words.colors[color.name]}
          >
            <input
              type="radio"
              name="strap"
              checked={color === chosen}
              onChange={() => choose(color)}
              className="peer sr-only"
            />
            <span
              className="block size-11 rounded-full bg-cover p-1 ring-offset-4 ring-offset-background [background-blend-mode:normal,overlay] peer-checked:ring-1 peer-checked:ring-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-foreground"
              style={{
                backgroundColor: color.hex,
                backgroundImage: LEATHER_IMAGE,
              }}
            >
              {/* The seam, in the colour of the strap's thread. */}
              <span
                className="block size-full rounded-full border-[1.5px] border-dashed"
                style={{ borderColor: color.thread }}
              />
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
