"use client";

import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { MathUtils } from "three";
import type { Dictionary } from "@/dictionaries/types";
import { holdWatch, releaseWatch, turnWatch } from "@/lib/handTurn";
import { stage } from "@/lib/stage";

const RADIANS_PER_PIXEL = 0.008;
const KEY_STEP = MathUtils.degToRad(15);
const MIN_DEGREES = -180;
const MAX_DEGREES = 180;

/**
 * Transparent area over the watch: drag or use the arrow keys to turn it.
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
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    turnBy(event.key === "ArrowRight" ? KEY_STEP : -KEY_STEP, 0);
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
