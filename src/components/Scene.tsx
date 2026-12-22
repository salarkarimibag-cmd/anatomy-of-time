"use client";

import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import type { Direction } from "@/config/locales";
import { BACKGROUND_COLOR, CAMERA_FOV } from "@/config/scene";
import { StageDirector } from "./StageDirector";
import { StudioLights } from "./StudioLights";
import { Watch } from "./Watch";

export function Scene({ direction }: { direction: Direction }) {
  return (
    <Canvas camera={{ fov: CAMERA_FOV }} frameloop="demand">
      <color attach="background" args={[BACKGROUND_COLOR]} />
      <Suspense fallback={null}>
        <Watch />
        <StudioLights />
        <StageDirector direction={direction} />
      </Suspense>
    </Canvas>
  );
}
