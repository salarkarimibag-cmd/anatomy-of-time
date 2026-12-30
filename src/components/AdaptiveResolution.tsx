"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { createResolutionControl } from "@/lib/resolutionControl";

/**
 * A longer gap is not a slow graphics card: the window was covered, a shader
 * was being prepared, or motion is reduced and there was nothing to draw.
 */
const LONGEST_FRAME_SECONDS = 0.1;

/** Keeps the picture as sharp as the device can draw without jerking. */
export function AdaptiveResolution() {
  const controlRef = useRef<ReturnType<typeof createResolutionControl>>(null);

  useFrame(({ viewport, setDpr }, seconds) => {
    if (seconds > LONGEST_FRAME_SECONDS) return;

    controlRef.current ??= createResolutionControl(viewport.initialDpr);
    const resolution = controlRef.current(seconds, viewport.dpr);
    if (resolution !== viewport.dpr) setDpr(resolution);
  });

  return null;
}
