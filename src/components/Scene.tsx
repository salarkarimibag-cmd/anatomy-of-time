"use client";

import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import type { Direction } from "@/config/locales";
import {
  BACKGROUND_COLOR,
  CAMERA_FOV,
  RESOLUTION_RANGE,
} from "@/config/scene";
import { AdaptiveResolution } from "./AdaptiveResolution";
import { Backdrop } from "./Backdrop";
import { KeyLight } from "./KeyLight";
import { StageDirector } from "./StageDirector";
import { StudioLights } from "./StudioLights";
import { Watch } from "./Watch";

export function Scene({ direction }: { direction: Direction }) {
  return (
    <Canvas
      camera={{ fov: CAMERA_FOV }}
      dpr={RESOLUTION_RANGE}
      frameloop="demand"
      shadows="percentage"
    >
      <color attach="background" args={[BACKGROUND_COLOR]} />
      <Suspense fallback={null}>
        <Watch />
        <StudioLights />
        <StageDirector direction={direction} />
        {/* After StageDirector: they follow the camera of the same frame. */}
        <Backdrop />
        <KeyLight />
        <AdaptiveResolution />
      </Suspense>
    </Canvas>
  );
}
