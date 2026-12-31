"use client";

import { useEffect } from "react";
import { addAfterEffect, useFrame } from "@react-three/fiber";
import { MathUtils, PerspectiveCamera } from "three";
import type { Direction } from "@/config/locales";
import { reportReady } from "@/lib/loadState";
import { FULL_SIZE_ASPECT, SHORT_SCREEN } from "@/config/scene";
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
      const isUpright = aspect <= 1;
      const fullSizeAspect =
        FULL_SIZE_ASPECT[isUpright ? "portrait" : "landscape"];
      // 0 on a tall screen or a wide one, 1 on the shortest upright one.
      const shortness = isUpright
        ? MathUtils.clamp(
            MathUtils.inverseLerp(
              SHORT_SCREEN.from,
              SHORT_SCREEN.to,
              size.height,
            ),
            0,
            1,
          )
        : 0;
      camera.zoom =
        view.zoom *
        Math.min(aspect / fullSizeAspect, 1) *
        MathUtils.lerp(1, SHORT_SCREEN.zoom, shortness);
      // Slides the picture without changing the perspective.
      camera.setViewOffset(
        size.width,
        size.height,
        -(view.shift * side + view.offset) * size.width,
        (view.lift + SHORT_SCREEN.lift * shortness) * size.height,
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
