"use client";

import { useEffect } from "react";
import { addAfterEffect, useFrame } from "@react-three/fiber";
import { PerspectiveCamera } from "three";
import type { Direction } from "@/config/locales";
import { reportReady } from "@/lib/loadState";
import { FULL_SIZE_ASPECT } from "@/config/scene";
import { stage } from "@/lib/stage";
import { playIntro } from "@/lib/storyAnimation";

/** Applies the current stage state to the camera and the lights. */
export function StageDirector({ direction }: { direction: Direction }) {
  // The watch stands opposite the text: right in English, left in Persian.
  const side = direction === "rtl" ? -1 : 1;

  // The first picture takes a while to draw. Starting the intro before it is
  // done would skip the beginning of the light sweep.
  useEffect(() => {
    let stopIntro: (() => void) | undefined;
    const stopWaiting = addAfterEffect(() => {
      stopWaiting();
      reportReady();
      stopIntro = playIntro();
    });
    return () => {
      stopWaiting();
      stopIntro?.();
    };
  }, []);

  useFrame(({ camera, scene, size }) => {
    const { view, intro, drift } = stage;

    camera.position.set(view.cameraX, view.cameraY, view.cameraZ);
    camera.lookAt(0, 0, view.targetZ);
    if (camera instanceof PerspectiveCamera) {
      const aspect = size.width / size.height;
      const fullSizeAspect =
        FULL_SIZE_ASPECT[aspect > 1 ? "landscape" : "portrait"];
      camera.zoom = view.zoom * Math.min(aspect / fullSizeAspect, 1);
      // Slides the picture without changing the perspective.
      camera.setViewOffset(
        size.width,
        size.height,
        -(view.shift * side + view.offset) * size.width,
        view.lift * size.height,
        size.width,
        size.height,
      );
    }

    scene.environmentIntensity = intro.brightness * view.brightness;
    scene.environmentRotation.y =
      view.lightAngle + intro.lightOffset + drift.angle;
  });

  return null;
}
