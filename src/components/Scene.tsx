"use client";

import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { BACKGROUND_COLOR, CAMERA_FOV } from "@/config/scene";
import { Escapement } from "./Escapement";
import { StageDirector } from "./StageDirector";
import { StudioLights } from "./StudioLights";
import { Watch } from "./Watch";

export function Scene() {
  return (
    <Canvas camera={{ fov: CAMERA_FOV }} frameloop="demand">
      <color attach="background" args={[BACKGROUND_COLOR]} />
      <Suspense fallback={null}>
        <Watch />
        <StudioLights />
        <StageDirector />
      </Suspense>
      <Suspense fallback={null}>
        <Escapement />
      </Suspense>
    </Canvas>
  );
}
