"use client";

import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import type { DirectionalLight } from "three";
import { WATCH_LAYERS } from "@/config/scene";
import { stage } from "@/lib/stage";

const DISTANCE = 9;
/** Where the light stands from the camera's point of view: up and to the left. */
const OFFSET = [-3.5, 4, 0] as const;
const SHADOW_MAP_SIZE = 2048;
/**
 * Drawing the shadows means drawing the watch a second time. Things move
 * slowly here, so doing it on every third frame looks the same. With reduced
 * motion a new picture may be a single frame, so every frame draws them.
 */
const FRAMES_PER_SHADOW = 3;
/** Half the width of the area with shadows, for the closed and the open watch. */
const CLOSED_AREA = 1.3;
const OPEN_AREA = 3.8;
/** Keeps surfaces from shading themselves. Coarser shadows need more of it. */
const BIAS_PER_AREA = 0.012;

/**
 * Decides where the shadows fall; the brightness itself comes from the studio
 * reflections (see SHADED_REFLECTIONS in metalFinish), hence the intensity of 0.
 * It follows the camera, so the front and the back both get shadows.
 */
export function KeyLight() {
  const lightRef = useRef<DirectionalLight>(null);
  const frameRef = useRef(0);
  const [reducedMotion] = useState(() =>
    window.matchMedia("(prefers-reduced-motion: reduce)"),
  );

  useFrame(({ camera }) => {
    const light = lightRef.current;
    if (!light) return;
    frameRef.current += 1;
    const isSkipped = frameRef.current % FRAMES_PER_SHADOW !== 0;
    if (isSkipped && !reducedMotion.matches) return;

    light.position
      .set(OFFSET[0], OFFSET[1], DISTANCE)
      .applyQuaternion(camera.quaternion);

    // A tight area gives sharper shadows, so it grows only as the watch opens.
    const openness = stage.layers.crystal / WATCH_LAYERS.crystal.explodedZ;
    const area = CLOSED_AREA + (OPEN_AREA - CLOSED_AREA) * openness;
    const shadowCamera = light.shadow.camera;
    shadowCamera.left = shadowCamera.bottom = -area;
    shadowCamera.right = shadowCamera.top = area;
    shadowCamera.updateProjectionMatrix();
    light.shadow.normalBias = area * BIAS_PER_AREA;
    light.shadow.needsUpdate = true;
  });

  return (
    <directionalLight
      ref={lightRef}
      castShadow
      intensity={0}
      shadow-autoUpdate={false}
      shadow-mapSize={[SHADOW_MAP_SIZE, SHADOW_MAP_SIZE]}
      shadow-camera-near={1}
      shadow-camera-far={20}
      shadow-bias={-0.0004}
      shadow-radius={3}
    />
  );
}
