"use client";

import { STRAP_COLORS } from "@/config/scene";
import type { Dictionary } from "@/dictionaries/types";
import { setStrapColor } from "@/lib/strapLeather";

export function StrapPicker({ words }: { words: Dictionary["strap"] }) {
  return (
    <fieldset className="mt-4">
      <legend className="sr-only">{words.label}</legend>
      <div className="flex gap-4">
        {STRAP_COLORS.map((color, index) => (
          <label
            key={color.name}
            className="cursor-pointer"
            title={words.colors[color.name]}
          >
            <input
              type="radio"
              name="strap"
              defaultChecked={index === 0}
              onChange={() => setStrapColor(color)}
              className="peer sr-only"
            />
            <span
              className="block size-10 rounded-full border border-foreground/30 ring-offset-4 ring-offset-background peer-checked:ring-1 peer-checked:ring-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-foreground"
              style={{ backgroundColor: color.hex }}
            />
            <span className="sr-only">{words.colors[color.name]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
