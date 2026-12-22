import gsap from "gsap";
import { invalidate } from "@react-three/fiber";
import { Color, type WebGLProgramParametersWithUniforms } from "three";
import { STRAP_COLORS } from "@/config/scene";

const FADE_SECONDS = 0.6;

const leatherColor = { value: new Color(STRAP_COLORS[0].hex) };

/**
 * Adds a leather colour to the strap's shader. The strap shares one texture
 * with its buckle, stitching and lining, so a plain tint would colour those
 * too. Only the leather is dark in that texture, which is how it is found.
 */
export function tintLeather(shader: WebGLProgramParametersWithUniforms) {
  shader.uniforms.leatherColor = leatherColor;
  shader.fragmentShader = shader.fragmentShader
    .replace(
      "#include <common>",
      `#include <common>
      uniform vec3 leatherColor;
      const float LEATHER_BRIGHTNESS = 0.112;`,
    )
    .replace(
      "#include <map_fragment>",
      `#include <map_fragment>
      float brightness = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
      float isLeather = 1.0 - smoothstep(0.2, 0.35, brightness);
      vec3 tinted = leatherColor * brightness / LEATHER_BRIGHTNESS;
      diffuseColor.rgb = mix(diffuseColor.rgb, tinted, isLeather);`,
    );
}

export function setStrapColor(hex: string) {
  const { r, g, b } = new Color(hex);
  gsap.to(leatherColor.value, {
    r,
    g,
    b,
    duration: FADE_SECONDS,
    overwrite: true,
    onUpdate: () => invalidate(),
  });
}
