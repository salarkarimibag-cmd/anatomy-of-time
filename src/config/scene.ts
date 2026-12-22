export const WATCH_MODEL_URL = "/models/watch.glb";
export const ESCAPEMENT_MODEL_URL = "/models/escapement.glb";

/** The model is in metres, so a real watch is only about 0.08 units tall. */
export const WATCH_SCALE = 40;

/** The escapement is modelled in millimetres and off centre. */
export const ESCAPEMENT_SCALE = 0.16;
export const ESCAPEMENT_CENTER = { x: 1.6, y: -1.1 };

/** Small steps per second of the second hand, like a mechanical watch. */
export const SECOND_HAND_STEPS = 6;

export const CAMERA_FOV = 35;

export const BACKGROUND_COLOR = "#080706";

/**
 * Layers of the watch from front to back. `parts` are node names written by
 * scripts/split-watch.mjs. `explodedZ` is how far the layer moves, in metres,
 * when the watch is open.
 */
export const WATCH_LAYERS = {
  crystal: { parts: ["crystal"], explodedZ: 0.075 },
  bezel: { parts: ["bezel"], explodedZ: 0.058 },
  hands: { parts: [], explodedZ: 0.044 },
  dial: { parts: ["dial"], explodedZ: 0.032 },
  frontBridge: { parts: ["frontBridge"], explodedZ: 0.02 },
  frontGears: { parts: ["frontGears"], explodedZ: 0.01 },
  mainplate: { parts: ["mainplate"], explodedZ: 0 },
  case: { parts: ["case", "crown"], explodedZ: -0.012 },
  backGears: { parts: ["backGears"], explodedZ: -0.028 },
  backBridge: { parts: ["backBridge"], explodedZ: -0.04 },
  rotor: { parts: ["rotor"], explodedZ: -0.052 },
  caseback: { parts: ["caseback"], explodedZ: -0.066 },
  backCrystal: { parts: ["backCrystal"], explodedZ: -0.08 },
} as const;

export type LayerName = keyof typeof WATCH_LAYERS;
export const LAYER_NAMES = Object.keys(WATCH_LAYERS) as LayerName[];

/** Everything the scroll can change about how the scene is seen. */
export type Shot = {
  cameraX: number;
  cameraY: number;
  cameraZ: number;
  /** Point on the watch's axis that the camera looks at. */
  targetZ: number;
  /** Moves the picture sideways, as a share of the screen width. */
  shift: number;
  /** Turns the watch around its vertical axis, in radians. */
  turn: number;
  /** Turns the studio lights around the watch, in radians. */
  lightAngle: number;
  brightness: number;
  strapOpacity: number;
  /** 1 shows the escapement instead of the watch. */
  heart: 0 | 1;
  /** How much the visitor's own dragging turns the watch, from 0 to 1. */
  dragAmount: number;
};

const HERO: Shot = {
  cameraX: 1.2,
  cameraY: 0.5,
  cameraZ: 5.4,
  targetZ: 0,
  shift: 0.18,
  turn: 0,
  lightAngle: 0,
  brightness: 1,
  strapOpacity: 1,
  heart: 0,
  dragAmount: 0,
};

const EXPLODED: Shot = {
  ...HERO,
  cameraX: 6.4,
  cameraY: 2.2,
  cameraZ: 5,
  targetZ: -0.1,
  shift: 0.15,
  lightAngle: 0.6,
  strapOpacity: 0,
};

export const SHOTS = {
  hero: HERO,
  face: {
    ...HERO,
    cameraX: -0.7,
    cameraY: -0.5,
    cameraZ: 2.7,
    shift: 0.2,
    lightAngle: 0.5,
  },
  exploded: EXPLODED,
  heart: {
    ...HERO,
    cameraX: -1.6,
    cameraY: -1.4,
    cameraZ: 4.2,
    shift: 0.2,
    brightness: 1.4,
    strapOpacity: 0,
    heart: 1,
  },
  /** The open watch again, now seen from behind. */
  backOpen: { ...EXPLODED, turn: Math.PI },
  back: {
    ...HERO,
    cameraX: 0.9,
    cameraY: 0.4,
    cameraZ: 3.8,
    turn: Math.PI,
    lightAngle: -0.7,
    strapOpacity: 0,
  },
  final: { ...HERO, turn: Math.PI * 2, dragAmount: 1 },
} satisfies Record<string, Shot>;

export type ShotName = keyof typeof SHOTS;

/** Leather colours for the last scene. The first is the model's own. */
export const STRAP_COLORS = [
  { name: "Burgundy", hex: "#5e3234" },
  { name: "Black", hex: "#23201f" },
  { name: "Navy", hex: "#22324f" },
  { name: "Forest", hex: "#2b4031" },
  { name: "Cognac", hex: "#8f5630" },
];
