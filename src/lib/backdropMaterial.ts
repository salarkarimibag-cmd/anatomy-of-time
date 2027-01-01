import { Color, ShaderMaterial, Vector2 } from "three";
import { STRAP_COLORS, type StrapColor } from "@/config/scene";
import { fadeColor, type Fade } from "./fadeColor";

const wallColor = { value: new Color(STRAP_COLORS[0].wall) };
const glowColor = { value: new Color(STRAP_COLORS[0].glow) };
const markColor = { value: new Color(STRAP_COLORS[0].mark) };

const VERTEX = /* glsl */ `
  varying vec2 vScreen;
  void main() {
    vScreen = uv;
    // The plane is two units wide, which is exactly the whole screen.
    gl_Position = vec4(position.xy, 1.0, 1.0);
  }
`;

/** Lengths are shares of the watch's own picture height, see `unit`. */
const FRAGMENT = /* glsl */ `
  varying vec2 vScreen;
  uniform vec2 size;
  uniform vec2 center;
  uniform float unit;
  uniform float angle;
  uniform float brightness;
  uniform vec3 wallColor;
  uniform vec3 glowColor;
  uniform vec3 markColor;

  const float TURN = 6.2831853;
  const float GLOW_RADIUS = 0.62;
  const float TRACK_RADIUS = 0.47;
  const float MINUTE_LENGTH = 0.016;
  const float HOUR_LENGTH = 0.035;
  const float RING_RADIUS = 0.46;
  const float MARK_STRENGTH = 0.13;
  const float RING_STRENGTH = 0.08;
  const float GRAIN = 0.012;

  // One pixel wide, with soft edges.
  float line(float pixels) {
    return 1.0 - smoothstep(0.4, 1.2, abs(pixels));
  }

  // Marks around the circle, reaching outwards from the track.
  float marks(float radius, float turn, float count, float markLength) {
    float toNearest = (fract(turn * count + 0.5) - 0.5) / count;
    float inside = step(TRACK_RADIUS, radius)
      * step(radius, TRACK_RADIUS + markLength);
    return line(toNearest * TURN * radius * unit) * inside;
  }

  float random(vec2 pixel) {
    return fract(sin(dot(pixel, vec2(12.9898, 78.233))) * 43758.5453);
  }

  void main() {
    vec2 fromCenter = (vScreen * size - center) / unit;
    float radius = length(fromCenter);
    float turn = (atan(fromCenter.y, fromCenter.x) + angle) / TURN;

    float glow = exp(-pow(radius / GLOW_RADIUS, 2.0) * 2.0);
    float drawing = max(
      marks(radius, turn, 60.0, MINUTE_LENGTH),
      marks(radius, turn, 12.0, HOUR_LENGTH)
    ) * MARK_STRENGTH;
    drawing += line((radius - RING_RADIUS) * unit) * RING_STRENGTH;

    vec3 color = mix(wallColor, glowColor, glow * brightness);
    color = mix(color, markColor, drawing * brightness);
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
    // Film grain. It also hides the steps between such dark shades.
    gl_FragColor.rgb += (random(floor(gl_FragCoord.xy)) - 0.5) * GRAIN;
  }
`;

export const backdropMaterial = new ShaderMaterial({
  vertexShader: VERTEX,
  fragmentShader: FRAGMENT,
  depthTest: false,
  depthWrite: false,
  uniforms: {
    size: { value: new Vector2() },
    center: { value: new Vector2() },
    unit: { value: 1 },
    angle: { value: 0 },
    brightness: { value: 0 },
    wallColor,
    glowColor,
    markColor,
  },
});

/** Gives the wall, the page around the canvas and the phone's browser bar the colour of a strap. */
export function fadeWallColor({ wall, glow, mark }: StrapColor, fade: Fade) {
  const browserBar = document.querySelector<HTMLMetaElement>(
    'meta[name="theme-color"]',
  );
  fadeColor(wallColor.value, wall, fade, () => {
    const color = wallColor.value.getStyle();
    document.documentElement.style.setProperty("--color-background", color);
    if (browserBar) browserBar.content = color;
  });
  fadeColor(glowColor.value, glow, fade);
  fadeColor(markColor.value, mark, fade);
}
