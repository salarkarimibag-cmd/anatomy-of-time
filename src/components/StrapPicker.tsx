"use client";

import { STRAP_COLORS } from "@/config/scene";
import { setStrapColor } from "@/lib/strapLeather";

export function StrapPicker() {
  return (
    <fieldset className="mt-4">
      <legend className="sr-only">Strap colour</legend>
      <div className="flex gap-4">
        {STRAP_COLORS.map(({ name, hex }, index) => (
          <label key={hex} className="cursor-pointer" title={name}>
            <input
              type="radio"
              name="strap"
              defaultChecked={index === 0}
              onChange={() => setStrapColor(hex)}
              className="peer sr-only"
            />
            <span
              className="block size-10 rounded-full border border-foreground/30 ring-offset-4 ring-offset-background peer-checked:ring-1 peer-checked:ring-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-foreground"
              style={{ backgroundColor: hex }}
            />
            <span className="sr-only">{name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
