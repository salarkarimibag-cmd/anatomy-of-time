"use client";

import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import type { Direction } from "@/config/locales";
import {
  CAMERA_FOV,
  RESOLUTION_RANGE,
  STRAP_COLORS,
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
      <color attach="background" args={[STRAP_COLORS[0].wall]} />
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
