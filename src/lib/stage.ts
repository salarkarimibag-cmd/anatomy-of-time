import { LAYER_NAMES, SHOTS, type LayerName, type Shot } from "@/config/scene";

/**
 * The current state of the 3D scene. GSAP writes to it while the page scrolls
 * and the canvas reads it on every frame. It is a plain object rather than
 * React state, so scrolling never re-renders a component.
 */
export const stage = {
  view: { ...SHOTS.landscape.hero } as Shot,
  /** Distance of each layer from its closed position, in metres. */
  layers: Object.fromEntries(LAYER_NAMES.map((name) => [name, 0])) as Record<
    LayerName,
    number
  >,
  /** Rotation of the winding rotor, in radians. */
  rotor: { angle: 0 },
  /** How far the visitor has turned the watch by hand, in radians. */
  drag: { yaw: 0, pitch: 0 },
  /** How far the watch leans towards the mouse or finger, in radians. */
  lean: { yaw: 0, pitch: 0 },
  /** The slow glide of the studio light, in radians. */
  drift: { angle: 0 },
  /** The turn that shows a new strap, in radians. */
  spin: { angle: 0 },
  /** How far the marks on the wall have turned, in radians. */
  backdrop: { angle: 0 },
  /** How much of the sound is there: 0 is only a tiny ticking, 1 is all of it. */
  sound: { fullness: 0 },
  /** Opening light sweep, played once when the model has loaded. */
  intro: { brightness: 0, lightOffset: -1.6 },
};
