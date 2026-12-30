import {
  MeshPhysicalMaterial,
  type MeshStandardMaterial,
  type WebGLProgramParametersWithUniforms,
} from "three";
import type { Finish } from "@/config/finishes";

/** Position on the part in millimetres, and its axes as the camera sees them. */
const VERTEX_VARYINGS = /* glsl */ `
  varying vec3 vPart;
  varying vec3 vPartNormal;
  varying vec3 vPartX;
  varying vec3 vPartY;
`;

/** Patterns are drawn on the xy plane. A part facing x is turned to fit. */
const VERTEX_MAIN = {
  z: /* glsl */ `
    vPart = position * 1000.0;
    vPartNormal = normal;
    vPartX = normalize(normalMatrix * vec3(1.0, 0.0, 0.0));
    vPartY = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));
  `,
  x: /* glsl */ `
    vPart = position.yzx * 1000.0;
    vPartNormal = normal.yzx;
    vPartX = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));
    vPartY = normalize(normalMatrix * vec3(0.0, 0.0, 1.0));
  `,
};

const FRAGMENT_PARS = /* glsl */ `
  ${VERTEX_VARYINGS}

  const vec3 STEEL = vec3(0.66, 0.64, 0.61);
  const vec3 GOLD = vec3(0.92, 0.62, 0.25);
  const vec3 RUBY = vec3(0.2, 0.002, 0.02);

  // A ramp from -0.5 to 0.5 that repeats, with its jump softened to one pixel.
  float ramp(float x) {
    float width = clamp(fwidth(x), 0.001, 0.5);
    float f = fract(x);
    float value = min(f / (1.0 - width), (1.0 - f) / width) - 0.5;
    return mix(value, 0.0, smoothstep(0.2, 0.5, width));
  }

  // Patterns are cut into the flat faces only, not into the edges.
  float getFlatness() {
    return smoothstep(0.9, 0.98, abs(normalize(vPartNormal).z));
  }

  vec3 toView(vec2 direction) {
    return normalize(vPartX * direction.x + vPartY * direction.y);
  }
`;

/** Replaces the noisy texture colour with a clean metal. */
const METAL_COLOR = /* glsl */ `
  vec3 texel = texture2D(map, vMapUv).rgb;
  float brightest = max(texel.r, max(texel.g, texel.b));
  float dullest = min(texel.r, min(texel.g, texel.b));
  float saturation = (brightest - dullest) / max(brightest, 0.001);
  float isRuby = smoothstep(2.0, 3.0, texel.r / max(texel.g, 0.001));
  vec3 metal = mix(STEEL, GOLD, smoothstep(0.35, 0.6, saturation));
  diffuseColor.rgb = diffuse * mix(metal, RUBY, isRuby);
`;

const LETTERING = /* glsl */ `
  diffuseColor.rgb *= mix(0.04, 1.0, smoothstep(0.08, 0.3, brightest));
`;

/**
 * On the caseback the letters are the most polished spots of all. Here they
 * become dark and matt, because a mirror vanishes when it reflects a lamp.
 */
const ETCHED_LETTERS = /* glsl */ `
  float isFace = smoothstep(0.04, 0.08, texelRoughness.g);
  diffuseColor.rgb *= mix(0.12, 1.0, isFace);
  roughnessFactor = mix(0.4, roughnessFactor, isFace);
`;

/** Rubies are stones, not metal. */
const RUBY_SURFACE = /* glsl */ `
  metalnessFactor *= 1.0 - isRuby;
  roughnessFactor = mix(roughnessFactor, 0.06, isRuby);
`;

/** Tilts the surface or sets the direction of its fine scratches. */
const PATTERNS = {
  stripes: {
    normal: /* glsl */ `
      vec2 across = vec2(0.94, 0.34);
      float stripe = ramp(dot(vPart.xy, across) / 2.4);
      normal = normalize(normal + toView(across) * stripe * 0.7 * getFlatness());
    `,
    scratches: /* glsl */ `vec3 scratch = toView(vec2(-0.34, 0.94));`,
  },
  turned: {
    normal: "",
    scratches: /* glsl */ `
      vec3 scratch = toView(vec2(-vPart.y, vPart.x) + 0.0001);
    `,
  },
  domed: {
    normal: /* glsl */ `
      normal = normalize(
        normal + (vPartX * vPart.x + vPartY * vPart.y) * 0.16 * getFlatness()
      );
    `,
    scratches: /* glsl */ `
      vec3 scratch = toView(vec2(-vPart.y, vPart.x) + 0.0001);
    `,
  },
  pearls: {
    normal: "",
    scratches: /* glsl */ `
      float row = floor(vPart.y / 1.3);
      vec2 cell = vec2(vPart.x / 1.5 + 0.5 * mod(row, 2.0), vPart.y / 1.3);
      vec2 fromCentre = fract(cell) - 0.5;
      vec3 scratch = toView(vec2(-fromCentre.y, fromCentre.x) + 0.0001);
      // From far away the pearls are smaller than a pixel and would flicker.
      material.anisotropy *= 0.7 * (1.0 - smoothstep(0.04, 0.14, fwidth(vPart.y)));
    `,
  },
  grooves: {
    normal: /* glsl */ `
      float groove = ramp(length(vPart.xy) / 0.3);
      normal = normalize(normal + toView(vPart.xy) * groove * 0.22 * getFlatness());
    `,
    scratches: "",
  },
} satisfies Record<
  NonNullable<Finish["pattern"]>,
  { normal: string; scratches: string }
>;

/** Strength of the brushed look, from 0 to 1. */
const ANISOTROPY = 0.75;

/**
 * Studio reflections light the metal, and reflections ignore shadows. Dimming
 * them where the key light is blocked gives the layers their depth.
 */
const SHADED_REFLECTIONS = /* glsl */ `
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    DirectionalLightShadow keyShadow = directionalLightShadows[0];
    float lit = getShadow(
      directionalShadowMap[0], keyShadow.shadowMapSize,
      keyShadow.shadowIntensity, keyShadow.shadowBias,
      keyShadow.shadowRadius, vDirectionalShadowCoord[0]
    );
    float shade = mix(0.22, 1.0, lit);
    reflectedLight.indirectSpecular *= shade;
    reflectedLight.indirectDiffuse *= shade;
  #endif
`;

/**
 * A flat face that mirrors a lamp would turn plain white. Above the knee,
 * brightness grows ever more slowly, so the pattern stays visible.
 */
const SOFT_HIGHLIGHTS = /* glsl */ `
  const float KNEE = 0.8;
  const float HEADROOM = 1.2;
  vec3 glare = reflectedLight.indirectSpecular;
  float peak = max(glare.r, max(glare.g, glare.b));
  float excess = max(peak - KNEE, 0.0);
  float softPeak = min(peak, KNEE) + excess * HEADROOM / (excess + HEADROOM);
  reflectedLight.indirectSpecular *= softPeak / max(peak, 0.001);
`;

function applyFinish(
  shader: WebGLProgramParametersWithUniforms,
  { pattern, color, axis = "z" }: Finish,
) {
  const { normal, scratches } = pattern
    ? PATTERNS[pattern]
    : { normal: "", scratches: "" };
  const isMetal = color === "metals" || color === "engraved";

  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", `#include <common>\n${VERTEX_VARYINGS}`)
    .replace("#include <begin_vertex>", `#include <begin_vertex>\n${VERTEX_MAIN[axis]}`);

  const after = (chunk: string, code: string) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      `#include <${chunk}>`,
      `#include <${chunk}>\n${code}`,
    );
  };
  after("common", FRAGMENT_PARS);
  if (isMetal) after("map_fragment", METAL_COLOR);
  if (color === "engraved") after("color_fragment", LETTERING);
  if (isMetal) after("metalnessmap_fragment", RUBY_SURFACE);
  if (color === "etched") after("roughnessmap_fragment", ETCHED_LETTERS);
  after("normal_fragment_maps", normal);
  if (scratches) {
    after(
      "lights_physical_fragment",
      `${scratches}
      material.anisotropy *= getFlatness();
      material.anisotropyB = scratch;
      material.anisotropyT = normalize(cross(scratch, normal));`,
    );
  }
  after("lights_fragment_end", SOFT_HIGHLIGHTS + SHADED_REFLECTIONS);
}

/** Builds a part's material from the model's own one and a finish. */
export function createFinish(source: MeshStandardMaterial, finish: Finish) {
  const hasOwnMaps = finish.color === "texture" || finish.color === "etched";
  const hasScratches = Boolean(
    finish.pattern && PATTERNS[finish.pattern].scratches,
  );
  const material = new MeshPhysicalMaterial({
    color: finish.tint ?? source.color,
    map: source.map,
    roughness: finish.roughness,
    roughnessMap: hasOwnMaps ? source.roughnessMap : null,
    metalness: 1,
    metalnessMap: hasOwnMaps ? source.metalnessMap : null,
    anisotropy: hasScratches ? ANISOTROPY : 0,
    side: source.side,
  });
  material.onBeforeCompile = (shader) => applyFinish(shader, finish);
  material.customProgramCacheKey = () => 
    `${finish.pattern}-${finish.color}-${finish.axis}`;
  return material;
}
