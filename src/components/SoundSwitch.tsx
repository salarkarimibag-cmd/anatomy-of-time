"use client";

import { useState } from "react";
import { startSound, stopSound } from "@/lib/watchSound";

/**
 * Off at first. It looks like the language links beside it: the ruler of
 * minutes is open under the word while the sound is on, and moves along with it.
 */
export function SoundSwitch({ label }: { label: string }) {
  const [isOn, setIsOn] = useState(false);

  function toggle() {
    if (isOn) stopSound();
    else startSound();
    setIsOn(!isOn);
  }

  return (
    <button
      type="button"
      aria-pressed={isOn}
      onClick={toggle}
      className="cursor-pointer px-2.5 py-3 text-foreground/60 transition-colors hover:text-foreground aria-pressed:text-foreground"
    >
      <span className="minute-scale pb-1">{label}</span>
    </button>
  );
}
