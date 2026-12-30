import {
  MeshPhysicalMaterial,
  type MeshStandardMaterial,
  type WebGLProgramParametersWithUniforms,
} from "three";
import type { Finish } from "@/config/finishes";
import {
  CONTACT_FRAGMENT_PARS,
  CONTACT_VERTEX,
  CONTACT_VERTEX_PARS,
  contactUniforms,
} from "./contactShadows";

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

  const vec3 STEEL = vec3(0.67, 0.655, 0.635);
  const vec3 GOLD = vec3(0.92, 0.62, 0.25);
  const vec3 RUBY = vec3(0.2, 0.002, 0.02);
  const vec3 RUBY_EDGE = vec3(0.45, 0.012, 0.07);
  const vec3 PAINT = vec3(0.72, 0.68, 0.58);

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

  float random(vec2 cell) {
    return fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
  }

  // Smooth noise from -0.5 to 0.5. Fades out where it would flicker.
  float noise(vec2 point) {
    vec2 cell = floor(point);
    vec2 f = smoothstep(0.0, 1.0, fract(point));
    float value = mix(
      mix(random(cell), random(cell + vec2(1.0, 0.0)), f.x),
      mix(random(cell + vec2(0.0, 1.0)), random(cell + 1.0), f.x),
      f.y
    ) - 0.5;
    return value * (1.0 - smoothstep(0.35, 0.9, fwidth(point.x)));
  }

  // Fine lines left by the brush. x runs across them, y along them, in mm.
  float brushLines(vec2 place) {
    return 0.6 * noise(place * vec2(13.0, 0.35)) + noise(place * vec2(31.0, 0.8));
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

/**
 * Watch rubies are rings: a polished axle turns in the hole, and a metal
 * collar holds the stone. Light gathers near the stone's rim.
 */
const drawJewels = (jewels: NonNullable<Finish["jewels"]>) => /* glsl */ `
  isRuby = 0.0;
  vec2 fromJewel = vec2(0.0);
  ${jewels
    .map(
      ({ x, y, radius }) => `{
        vec2 place = (vPart.xy - vec2(${x.toFixed(2)}, ${y.toFixed(2)})) / ${radius.toFixed(2)};
        float reach = length(place);
        if (reach < 1.4) {
          float blur = fwidth(reach);
          float stone = 1.0 - smoothstep(1.0 - blur, 1.0 + blur, reach);
          float hole = 1.0 - smoothstep(0.26 - blur, 0.26 + blur, reach);
          float gap = smoothstep(0.26, 0.3, reach) * (1.0 - smoothstep(0.32, 0.42, reach));
          isRuby = stone * (1.0 - hole);
          vec3 ruby = mix(RUBY, RUBY_EDGE, smoothstep(0.35, 0.95, reach));
          diffuseColor.rgb = mix(STEEL, ruby * (1.0 - 0.8 * gap), isRuby);
          fromJewel = place * step(0.26, reach);
        }
      }`,
    )
    .join("\n")}
`;

/** The stone is rounded and the collar around it slopes down towards it. */
const JEWEL_RELIEF = /* glsl */ `
  normal = normalize(
    normal
      + (vPartX * fromJewel.x + vPartY * fromJewel.y) * mix(-0.35, 0.45, isRuby)
  );
`;

/** The minute ring is printed on paint, which is matt and not metal. */
const paintInside = (radius: number) => /* glsl */ `
  float isPaint = 1.0 - smoothstep(-0.05, 0.05, length(vPart.xy) - ${radius.toFixed(2)});
  diffuseColor.rgb = mix(diffuseColor.rgb, PAINT, isPaint);
`;
const PAINT_SURFACE = /* glsl */ `
  metalnessFactor *= 1.0 - isPaint;
  roughnessFactor = mix(roughnessFactor, 0.55, isPaint);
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

/**
 * Reflections are looked up as if the lamps were infinitely far away, so a flat
 * plate would mirror a single spot and look like grey card. Bending the normal
 * outwards has the effect of lamps close by: the light changes over the plate.
 */
const NEAR_LAMPS = /* glsl */ `
  const float LAMP_DISTANCE = 55.0;
  normal = normalize(
    normal
      + (vPartX * vPart.x + vPartY * vPart.y) / LAMP_DISTANCE * getFlatness()
  );
`;

/**
 * How each pattern's brush moved: x across its lines, y along them, in mm. The
 * angle has no sign, because the jump from -180 to 180 would show as a seam.
 */
const BRUSH_PLACES = {
  straight: "vec2(dot(vPart.xy, vec2(-0.34, 0.94)), dot(vPart.xy, vec2(0.94, 0.34)))",
  round: "vec2(length(vPart.xy), abs(atan(vPart.y, vPart.x)) * 6.0)",
  lengthwise: "vPart.xy",
};

/** The lines catch the light, so they show as lighter and darker metal. */
const brushedMetal = (place: string, coverage = "getFlatness()") => /* glsl */ `
  float brushed = brushLines(${place}) * ${coverage};
  diffuseColor.rgb *= 1.0 + brushed * 0.32;
`;

/** Coverage for sloping faces, which getFlatness would leave out. */
const FACING_OUT = "smoothstep(0.3, 0.6, abs(normalize(vPartNormal).z))";

/** Tilts the surface or sets the direction of its fine scratches. */
const PATTERNS = {
  stripes: {
    brush: /* glsl */ `
      ${brushedMetal(BRUSH_PLACES.straight)}
      float ridge = ramp(dot(vPart.xy, vec2(0.94, 0.34)) / 2.4);
      diffuseColor.rgb *= 1.0 + ridge * 0.4 * getFlatness();
    `,
    normal: /* glsl */ `
      vec2 across = vec2(0.94, 0.34);
      float stripe = ramp(dot(vPart.xy, across) / 2.4);
      normal = normalize(normal + toView(across) * stripe * 0.7 * getFlatness());
    `,
    scratches: /* glsl */ `vec3 scratch = toView(vec2(-0.34, 0.94));`,
  },
  turned: {
    brush: brushedMetal(BRUSH_PLACES.round),
    normal: "",
    scratches: /* glsl */ `
      vec3 scratch = toView(vec2(-vPart.y, vPart.x) + 0.0001);
    `,
  },
  case: {
    // The lugs begin where the round part of the case ends.
    brush: brushedMetal(
      `mix(${BRUSH_PLACES.round}, ${BRUSH_PLACES.lengthwise}, step(21.5, length(vPart.xy)))`,
      FACING_OUT,
    ),
    normal: "",
    scratches: "",
  },
  bezel: {
    brush: brushedMetal(BRUSH_PLACES.round, FACING_OUT),
    normal: "",
    scratches: "",
  },
  domed: {
    brush: "",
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
    brush: "",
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
    brush: "",
    normal: /* glsl */ `
      float groove = ramp(length(vPart.xy) / 0.3);
      normal = normalize(normal + toView(vPart.xy) * groove * 0.22 * getFlatness());
    `,
    scratches: "",
  },
} satisfies Record<
  NonNullable<Finish["pattern"]>,
  { brush: string; normal: string; scratches: string }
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

/** Darkens joints, holes and the parts deep inside them. */
const CONTACT_SHADOWS = /* glsl */ `
  float openness = getOpenness();
  reflectedLight.indirectSpecular *= openness;
  reflectedLight.indirectDiffuse *= openness;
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
  { pattern, color, axis = "z", jewels, paintedRadius }: Finish,
) {
  const { brush, normal, scratches } = pattern
    ? PATTERNS[pattern]
    : { brush: "", normal: "", scratches: "" };
  const isMetal = color === "metals" || color === "engraved";

  Object.assign(shader.uniforms, contactUniforms);
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", `#include <common>\n${VERTEX_VARYINGS}${CONTACT_VERTEX_PARS}`)
    .replace("#include <begin_vertex>", `#include <begin_vertex>\n${VERTEX_MAIN[axis]}${CONTACT_VERTEX}`);

  const after = (chunk: string, code: string) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      `#include <${chunk}>`,
      `#include <${chunk}>\n${code}`,
    );
  };
  after("common", FRAGMENT_PARS + CONTACT_FRAGMENT_PARS);
  if (isMetal) after("map_fragment", METAL_COLOR);
  // Code added to the same place later runs earlier.
  if (color === "engraved") after("color_fragment", LETTERING);
  if (paintedRadius) {
    after("color_fragment", paintInside(paintedRadius));
    after("metalnessmap_fragment", PAINT_SURFACE);
  }
  if (jewels) after("color_fragment", drawJewels(jewels));
  if (brush) after("color_fragment", brush);
  if (isMetal) after("metalnessmap_fragment", RUBY_SURFACE);
  if (color === "etched") after("roughnessmap_fragment", ETCHED_LETTERS);
  after(
    "normal_fragment_maps",
    NEAR_LAMPS + normal + (jewels ? JEWEL_RELIEF : ""),
  );
  if (scratches) {
    after(
      "lights_physical_fragment",
      `${scratches}
      material.anisotropy *= getFlatness();
      material.anisotropyB = scratch;
      material.anisotropyT = normalize(cross(scratch, normal));`,
    );
  }
  after("lights_fragment_end", SOFT_HIGHLIGHTS + SHADED_REFLECTIONS + CONTACT_SHADOWS);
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
  // The jewels and the paint are written into the code of the shader.
  material.customProgramCacheKey = () => JSON.stringify(finish);
  return material;
}
