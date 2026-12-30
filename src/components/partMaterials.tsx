import type { ReactElement } from "react";
import { AdditiveBlending } from "three";

/**
 * Almost black with additive blending: the glass itself adds a faint haze
 * and its reflections do the rest. Much cheaper than real transmission,
 * which draws the whole scene a second time.
 */
const glass = (
  <meshPhysicalMaterial
    color="#0c0d0f"
    roughness={0.08}
    specularIntensity={0.15}
    blending={AdditiveBlending}
    transparent
    depthWrite={false}
  />
);

/** Parts whose material from the model file is replaced. */
export const PART_MATERIALS: Partial<Record<string, ReactElement>> = {
  crystal: glass,
  backCrystal: glass,
};
