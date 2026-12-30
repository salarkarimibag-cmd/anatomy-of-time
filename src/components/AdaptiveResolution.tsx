"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";

/** Slower than this feels jerky while scrolling. */
const LOWEST_FRAME_RATE = 45;
/** Long enough for one short hiccup not to count. */
const SAMPLE_SECONDS = 2;
/**
 * A longer gap is not a slow graphics card: the window was covered, a shader
 * was being prepared, or motion is reduced and there was nothing to draw.
 */
const LONGEST_FRAME_SECONDS = 0.1;
/** Canvas pixels per CSS pixel. Below 1 the watch would look blurred. */
const RESOLUTION_STEP = 0.25;
const LOWEST_RESOLUTION = 1;

/**
 * Most of the work is per pixel, so a slow device gets a slightly softer
 * picture instead of a jerky one. The resolution never goes back up, because
 * switching to and fro would be more visible than either picture.
 */
export function AdaptiveResolution() {
  const sampleRef = useRef({ frames: 0, seconds: 0 });

  useFrame(({ viewport, setDpr }, seconds) => {
    if (seconds > LONGEST_FRAME_SECONDS) return;

    const sample = sampleRef.current;
    sample.frames += 1;
    sample.seconds += seconds;
    if (sample.seconds < SAMPLE_SECONDS) return;

    const frameRate = sample.frames / sample.seconds;
    sampleRef.current = { frames: 0, seconds: 0 };
    if (frameRate < LOWEST_FRAME_RATE && viewport.dpr > LOWEST_RESOLUTION) {
      setDpr(Math.max(viewport.dpr - RESOLUTION_STEP, LOWEST_RESOLUTION));
    }
  });

  return null;
}
