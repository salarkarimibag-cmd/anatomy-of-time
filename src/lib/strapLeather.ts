import {
  Color,
  FrontSide,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Texture,
  type WebGLProgramParametersWithUniforms,
} from "three";
import { STRAP_COLORS, type StrapColor } from "@/config/scene";
import { fadeColor, type Fade } from "./fadeColor";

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
  // The strap's texture covers 220 mm and one tile of grain covers 10 mm.
  const float GRAIN_REPEAT = 220.0 / 10.0;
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
  dyed *= mix(0.78, 1.04, grain.b);
  diffuseColor.rgb = mix(diffuseColor.rgb, dyed, isLeather);
`;

/** Smooth, waxed leather has a soft sheen; only the creases stay matt. */
const LEATHER_ROUGHNESS = /* glsl */ `
  roughnessFactor = mix(roughnessFactor, mix(0.7, 0.46, grain.b), isLeather);
`;

/** Tilts the surface along the slopes of the grain. */
const LEATHER_RELIEF = /* glsl */ `
  const float RELIEF = 0.16;
  vec2 slope = (grain.rg * 2.0 - 1.0) * RELIEF * isLeather;
  normal = normalize(normal + tbn[0] * slope.x + tbn[1] * slope.y);
`;

/**
 * The buckle's name is engraved on the outside of one arm, where the model has
 * it. Measured there in mm: `right` and `up` are the directions of the text.
 */
const ENGRAVING_VERTEX_PARS = /* glsl */ `
  varying vec3 vStrap;
  varying vec3 vTextRight;
  varying vec3 vTextUp;
  const vec3 TEXT_RIGHT = vec3(0.0, -0.885, -0.465);
  const vec3 TEXT_UP = vec3(0.0, 0.465, -0.885);
  const vec3 TEXT_CENTER = vec3(12.3, -0.86, -66.07);
`;
const ENGRAVING_VERTEX = /* glsl */ `
  vec3 fromText = position * 1000.0 - TEXT_CENTER;
  vStrap = vec3(dot(fromText, TEXT_RIGHT), dot(fromText, TEXT_UP), fromText.x);
  vTextRight = normalMatrix * TEXT_RIGHT;
  vTextUp = normalMatrix * TEXT_UP;
`;
const ENGRAVING_PARS = /* glsl */ `
  varying vec3 vStrap;
  varying vec3 vTextRight;
  varying vec3 vTextUp;
  uniform sampler2D engravingMap;
  const vec2 ENGRAVING_SIZE = vec2(8.4, 2.4);

  // How deep the metal is cut at a point of the text, from 0 to 1.
  float getCut(vec2 place) {
    return texture2D(engravingMap, place / ENGRAVING_SIZE + 0.5).r;
  }
`;

/** Cut metal is rough and light hardly reaches it, so the letters are dark. */
const ENGRAVING_COLOR = /* glsl */ `
  vec2 fromEdge = ENGRAVING_SIZE * 0.5 - abs(vStrap.xy);
  // The arm's outside is the only surface this far from the strap's middle.
  float onArm = step(0.0, min(fromEdge.x, fromEdge.y)) * step(-0.6, vStrap.z);
  float cut = getCut(vStrap.xy) * onArm;
  diffuseColor.rgb *= mix(1.0, 0.1, cut);
`;
const ENGRAVING_ROUGHNESS = /* glsl */ `
  roughnessFactor = mix(roughnessFactor, 0.6, cut);
`;

/** Replaces the model's own blurred letters with walls that catch the light. */
const ENGRAVING_RELIEF = /* glsl */ `
  const float WALL = 0.05;
  const float DEPTH = 0.6;
  vec2 wall = vec2(
    getCut(vStrap.xy + vec2(WALL, 0.0)) - getCut(vStrap.xy - vec2(WALL, 0.0)),
    getCut(vStrap.xy + vec2(0.0, WALL)) - getCut(vStrap.xy - vec2(0.0, WALL))
  ) * DEPTH;
  vec3 engraved = nonPerturbedNormal
    + normalize(vTextRight) * wall.x + normalize(vTextUp) * wall.y;
  normal = normalize(mix(normal, engraved, onArm));
`;

/** Builds the strap's material from the model's own one and our two textures. */
export function createLeather(
  source: MeshStandardMaterial,
  grain: Texture,
  engraving: Texture,
) {
  const material = source.clone();
  material.transparent = true;
  // The strap is a closed solid, so its inside never shows. The model marks it
  // as two-sided, and three.js draws two-sided transparent parts twice.
  material.side = FrontSide;
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.leatherColor = leatherColor;
    shader.uniforms.grainMap = { value: grain };
    shader.uniforms.engravingMap = { value: engraving };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${ENGRAVING_VERTEX_PARS}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${ENGRAVING_VERTEX}`);

    const after = (chunk: string, code: string) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        `#include <${chunk}>`,
        `#include <${chunk}>\n${code}`,
      );
    };
    after("common", LEATHER_PARS + ENGRAVING_PARS);
    after("map_fragment", LEATHER_COLOR + ENGRAVING_COLOR);
    after("roughnessmap_fragment", LEATHER_ROUGHNESS + ENGRAVING_ROUGHNESS);
    after("normal_fragment_maps", LEATHER_RELIEF + ENGRAVING_RELIEF);
  };
  return material;
}

export function fadeStrapColor({ hex, thread }: StrapColor, fade: Fade) {
  fadeColor(leatherColor.value, hex, fade);
  fadeColor(threadMaterial.color, thread, fade);
}
