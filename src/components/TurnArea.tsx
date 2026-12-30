"use client";

import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { invalidate } from "@react-three/fiber";
import { MathUtils } from "three";
import type { Dictionary } from "@/dictionaries/types";
import { stage } from "@/lib/stage";

const RADIANS_PER_PIXEL = 0.008;
const KEY_STEP = MathUtils.degToRad(15);
const MAX_PITCH = 0.6;
const MIN_DEGREES = -180;
const MAX_DEGREES = 180;

/** Transparent area over the watch: drag or use the arrow keys to turn it. */
export function TurnArea({ words }: { words: Dictionary["turn"] }) {
  const [degrees, setDegrees] = useState(0);

  function turnBy(yaw: number, pitch: number) {
    const { drag } = stage;
    drag.yaw += yaw;
    drag.pitch = MathUtils.clamp(drag.pitch + pitch, -MAX_PITCH, MAX_PITCH);
    invalidate();

    const total = Math.round(MathUtils.radToDeg(drag.yaw));
    setDegrees(
      MathUtils.euclideanModulo(total - MIN_DEGREES, 360) + MIN_DEGREES,
    );
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    turnBy(
      event.movementX * RADIANS_PER_PIXEL,
      event.movementY * RADIANS_PER_PIXEL,
    );
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowRight") turnBy(KEY_STEP, 0);
    if (event.key === "ArrowLeft") turnBy(-KEY_STEP, 0);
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
      onPointerDown={(event) =>
        event.currentTarget.setPointerCapture(event.pointerId)
      }
      onPointerMove={handlePointerMove}
      onKeyDown={handleKeyDown}
      className="absolute top-0 end-0 h-full w-1/2 portrait:h-3/5 portrait:w-full cursor-grab touch-pan-y rounded-lg outline-offset-[-1rem] select-none focus-visible:outline-1 focus-visible:outline-foreground/50 active:cursor-grabbing"
    />
  );
}
