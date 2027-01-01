"use client";

import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { MathUtils } from "three";
import type { Dictionary } from "@/dictionaries/types";
import { holdWatch, releaseWatch, turnWatch } from "@/lib/handTurn";
import { stage } from "@/lib/stage";

const RADIANS_PER_PIXEL = 0.008;
const MIN_DEGREES = -180;
const MAX_DEGREES = 180;
const KEY_STEP = 15;
/** The keys of any slider: these turn the watch further, in degrees. */
const STEP_KEYS: Partial<Record<string, number>> = {
  ArrowRight: KEY_STEP,
  ArrowUp: KEY_STEP,
  ArrowLeft: -KEY_STEP,
  ArrowDown: -KEY_STEP,
};
/** And these turn it to one end. Both show its back. */
const END_KEYS: Partial<Record<string, number>> = {
  Home: MIN_DEGREES,
  End: MAX_DEGREES,
};

/**
 * Transparent area over the watch: drag or use the keyboard to turn it.
 * Afterwards the watch goes back by itself.
 */
export function TurnArea({ words }: { words: Dictionary["turn"] }) {
  const [degrees, setDegrees] = useState(0);

  function turnBy(yaw: number, pitch: number) {
    turnWatch(yaw, pitch);
    setDegrees(Math.round(MathUtils.radToDeg(stage.drag.yaw)));
  }

  function release() {
    releaseWatch(() => setDegrees(0));
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    holdWatch();
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    turnBy(
      event.movementX * RADIANS_PER_PIXEL,
      event.movementY * RADIANS_PER_PIXEL,
    );
  }

  function handleKeyDown(event: KeyboardEvent) {
    // Together with these, the arrows belong to the browser: Alt+Left goes back.
    if (event.altKey || event.ctrlKey || event.metaKey) return;

    const step = STEP_KEYS[event.key];
    const end = END_KEYS[event.key];
    if (step !== undefined) {
      turnBy(MathUtils.degToRad(step), 0);
    } else if (end !== undefined) {
      turnWatch(MathUtils.degToRad(end) - stage.drag.yaw, 0);
      setDegrees(end);
    } else {
      return;
    }
    // These keys would also scroll the page.
    event.preventDefault();
    release();
  }

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={words.label}
      aria-valuemin={MIN_DEGREES}
      aria-valuemax={MAX_DEGREES}
      aria-valuenow={degrees}
      aria-valuetext={`${degrees} ${words.unit}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onLostPointerCapture={release}
      onKeyDown={handleKeyDown}
      className="absolute top-0 end-0 h-full w-1/2 portrait:h-3/5 portrait:w-full cursor-grab touch-pan-y rounded-lg outline-offset-[-1rem] select-none focus-visible:outline-1 focus-visible:outline-foreground/50 active:cursor-grabbing"
    />
  );
}
