"use client";

import { useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { PerspectiveCamera } from "three";
import type { Direction } from "@/config/locales";
import { stage } from "@/lib/stage";
import { playIntro } from "@/lib/storyAnimation";

/** Applies the current stage state to the camera and the lights. */
export function StageDirector({ direction }: { direction: Direction }) {
  // The watch stands opposite the text: right in English, left in Persian.
  const side = direction === "rtl" ? -1 : 1;

  useEffect(() => playIntro(), []);

  useFrame(({ camera, scene, size }) => {
    const { view, intro } = stage;

    camera.position.set(view.cameraX, view.cameraY, view.cameraZ);
    camera.lookAt(0, 0, view.targetZ);
    if (camera instanceof PerspectiveCamera) {
      // Slides the picture sideways without changing the perspective.
      camera.setViewOffset(
        size.width,
        size.height,
        -view.shift * side * size.width,
        0,
        size.width,
        size.height,
      );
    }

    scene.environmentIntensity = intro.brightness * view.brightness;
    scene.environmentRotation.y = view.lightAngle + intro.lightOffset;
  });

  return null;
}
