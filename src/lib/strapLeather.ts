import gsap from "gsap";
import { invalidate } from "@react-three/fiber";
import {
  Color,
  FrontSide,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Texture,
  type WebGLProgramParametersWithUniforms,
} from "three";
import { STRAP_COLORS, type StrapColor } from "@/config/scene";

const leatherColor = { value: new Color(STRAP_COLORS[0].hex) };

/** Waxed thread: matt, so it stands apart from the leather. */
export const threadMaterial = new MeshStandardMaterial({
  color: STRAP_COLORS[0].thread,
  roughness: 0.75,
  transparent: true,
});

/**
 * Draws nothing, but marks how near the strap is. Drawn first while the strap
 * fades, it keeps the far side from showing through the near side.
 */
export const strapDepthMaterial = new MeshBasicMaterial({
  colorWrite: false,
  transparent: true,
  // A hair further away, so the strap itself still passes the depth test.
  polygonOffset: true,
  polygonOffsetFactor: 1,
  polygonOffsetUnits: 1,
});

const LEATHER_PARS = /* glsl */ `
  uniform vec3 leatherColor;
  uniform sampler2D grainMap;
  // The strap's texture covers 220 mm and one tile of grain covers 15 mm.
  const float GRAIN_REPEAT = 220.0 / 15.0;
  const float LEATHER_BRIGHTNESS = 0.112;
`;

/**
 * The strap shares one texture with its buckle and lining, so a plain tint
 * would colour those too. Only the leather is dark in that texture, which is
 * how it is found. Dye gathers in the creases, so they are darker.
 */
const LEATHER_COLOR = /* glsl */ `
  float brightness = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
  float isLeather = 1.0 - smoothstep(0.2, 0.35, brightness);
  vec3 grain = texture2D(grainMap, vMapUv * GRAIN_REPEAT).rgb;
  vec3 dyed = leatherColor * brightness / LEATHER_BRIGHTNESS;
  dyed *= mix(0.5, 1.08, grain.b);
  diffuseColor.rgb = mix(diffuseColor.rgb, dyed, isLeather);
`;

/** Wear polishes the tops of the pebbles while the creases stay matt. */
const LEATHER_ROUGHNESS = /* glsl */ `
  roughnessFactor = mix(roughnessFactor, mix(0.85, 0.58, grain.b), isLeather);
`;

/** Tilts the surface along the slopes of the grain. */
const LEATHER_RELIEF = /* glsl */ `
  const float RELIEF = 0.45;
  vec2 slope = (grain.rg * 2.0 - 1.0) * RELIEF * isLeather;
  normal = normalize(normal + tbn[0] * slope.x + tbn[1] * slope.y);
`;

/** Builds the strap's material from the model's own one and a tile of grain. */
export function createLeather(source: MeshStandardMaterial, grain: Texture) {
  const material = source.clone();
  material.transparent = true;
  // The strap is a closed solid, so its inside never shows. The model marks it
  // as two-sided, and three.js draws two-sided transparent parts twice.
  material.side = FrontSide;
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.leatherColor = leatherColor;
    shader.uniforms.grainMap = { value: grain };

    const after = (chunk: string, code: string) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        `#include <${chunk}>`,
        `#include <${chunk}>\n${code}`,
      );
    };
    after("common", LEATHER_PARS);
    after("map_fragment", LEATHER_COLOR);
    after("roughnessmap_fragment", LEATHER_ROUGHNESS);
    after("normal_fragment_maps", LEATHER_RELIEF);
  };
  return material;
}

export function fadeStrapColor(
  { hex, thread }: StrapColor,
  duration: number,
  delay: number,
) {
  const fade = (color: Color, target: string) => {
    const { r, g, b } = new Color(target);
    gsap.to(color, {
      r,
      g,
      b,
      duration,
      delay,
      overwrite: true,
      onUpdate: () => invalidate(),
    });
  };
  fade(leatherColor.value, hex);
  fade(threadMaterial.color, thread);
}
