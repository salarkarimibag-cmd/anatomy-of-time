import type { ReactElement } from "react";
import {
  AdditiveBlending,
  type WebGLProgramParametersWithUniforms,
} from "three";

/**
 * Radius of the glass's curve, in metres. The model's glass is flat and would
 * mirror a single spot; a slight dome catches the lamps along its edge.
 */
const DOME_RADIUS = 0.045;

function curveGlass(shader: WebGLProgramParametersWithUniforms) {
  shader.vertexShader = shader.vertexShader.replace(
    "#include <beginnormal_vertex>",
    `#include <beginnormal_vertex>
    objectNormal = normalize(
      objectNormal + vec3(position.xy / ${DOME_RADIUS}, 0.0)
    );`,
  );
}

/**
 * Almost black with additive blending: the glass itself adds a faint haze
 * and its reflections do the rest. Much cheaper than real transmission,
 * which draws the whole scene a second time.
 */
const glass = (
  <meshPhysicalMaterial
    color="#0c0d0f"
    roughness={0.12}
    specularIntensity={0.1}
    blending={AdditiveBlending}
    transparent
    depthWrite={false}
    onBeforeCompile={curveGlass}
  />
);

/** Parts whose material from the model file is replaced. */
export const PART_MATERIALS: Partial<Record<string, ReactElement>> = {
  crystal: glass,
  backCrystal: glass,
};
