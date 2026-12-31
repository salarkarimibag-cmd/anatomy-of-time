export const WATCH_MODEL_URL = "/models/watch.glb";
/** Relief of the strap, drawn by scripts/leather-grain.mjs. */
export const LEATHER_GRAIN_URL = "/textures/leather-grain.jpg";
/** Grey picture of lit leather; middle grey stands for the strap's own colour. */
export const LEATHER_SWATCH_URL = "/textures/leather-swatch.jpg";
/** Letters on the buckle, drawn by scripts/buckle-engraving.mjs. */
export const BUCKLE_ENGRAVING_URL = "/textures/buckle-engraving.png";

/** The model is in metres, so a real watch is only about 0.08 units tall. */
export const WATCH_SCALE = 40;

/** Small steps per second of the second hand, like a mechanical watch. */
export const SECOND_HAND_STEPS = 6;

/** Left alone for this long, the watch goes back to its own position. */
export const IDLE_SECONDS = 2.5;

export const CAMERA_FOV = 35;
/** In windows narrower than this (width / height) the watch gets smaller. */
export const FULL_SIZE_ASPECT = { landscape: 2, portrait: 0.6 };
/**
 * The text under the watch needs about the same height on every upright screen,
 * so on a short one the watch gets smaller and moves up. The change grows from
 * nothing at `from` pixels of height to all of it at `to`.
 */
export const SHORT_SCREEN = {
  from: 720,
  to: 568,
  /** Share of its size that the picture keeps. */
  zoom: 0.8,
  /** Extra share of the screen height that the picture moves up. */
  lift: 0.05,
};

/**
 * Lowest and highest number of canvas pixels per CSS pixel. Many phones have
 * three; AdaptiveResolution lowers it where that is too much work.
 */
export const RESOLUTION_RANGE: [number, number] = [1, 3];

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
  frontBridge: { parts: ["frontBridge", "centreWheelTop"], explodedZ: 0.02 },
  frontGears: {
    parts: [
      "frontGears",
      "frontWheel1",
      "frontWheel2",
      "frontWheel3",
      "frontWheel4",
      "frontWheel5",
      "frontWheel6",
      "escapeWheel",
      "centreWheel",
      "balance",
    ],
    explodedZ: 0.01,
  },
  mainplate: { parts: ["mainplate", "caseback"], explodedZ: 0 },
  case: { parts: ["case", "crown"], explodedZ: -0.012 },
  backGears: {
    parts: [
      "backGears",
      "barrel",
      "backWheel1",
      "backWheel2",
      "backWheel3",
      "backWheel4",
      "backWheel5",
    ],
    explodedZ: -0.028,
  },
  backBridge: { parts: ["backBridge"], explodedZ: -0.04 },
  rotor: { parts: ["rotor"], explodedZ: -0.052 },
  caseback: { parts: ["casebackRing"], explodedZ: -0.066 },
  backCrystal: { parts: ["backCrystal"], explodedZ: -0.08 },
} as const;

export type LayerName = keyof typeof WATCH_LAYERS;
export const LAYER_NAMES = Object.keys(WATCH_LAYERS) as LayerName[];

/** Speed of the slowest wheels, in radians per second. */
export const GEAR_SPEED = 0.15;
/** The balance swings back and forth: how far, in radians, and how often. */
export const BALANCE_SWING = 0.9;
export const BALANCE_SECONDS = 1.2;

/** Speed as a multiple of GEAR_SPEED, or "swing" for the balance. */
export type GearMotion = number | "swing";

/**
 * How each wheel moves. Wheels that touch turn in opposite directions, and a
 * smaller wheel turns faster by the ratio of the two radii. Real wheels are
 * mostly too slow to see, so these are faster than in a real watch.
 */
export const GEAR_MOTIONS: Partial<Record<string, GearMotion>> = {
  frontWheel1: 1,
  frontWheel2: -1.7,
  frontWheel3: 2.2,
  frontWheel4: -2.3,
  frontWheel5: -2.4,
  frontWheel6: 2.4,
  escapeWheel: -2.3,
  centreWheel: 2.1,
  centreWheelTop: 2.1,
  balance: "swing",
  barrel: 1,
  backWheel1: -1.9,
  backWheel2: -2.3,
  backWheel3: 2.4,
  backWheel4: -2.7,
  backWheel5: 2.9,
};

/** Everything the scroll can change about how the scene is seen. */
export type Shot = {
  cameraX: number;
  cameraY: number;
  cameraZ: number;
  /** Point on the watch's axis that the camera looks at. */
  targetZ: number;
  /** Moves the picture away from the text, as a share of the screen width. */
  shift: number;
  /**
   * Moves the picture to the right in every language, as a share of the screen
   * width. The open watch reaches further to one side of its centre.
   */
  offset: number;
  /** Moves the picture up, as a share of the screen height. */
  lift: number;
  /** Enlarges the picture without changing the perspective. */
  zoom: number;
  /** Turns the watch around its vertical axis, in radians. */
  turn: number;
  /** Turns the studio lights around the watch, in radians. */
  lightAngle: number;
  brightness: number;
  strapOpacity: number;
  /** How much the visitor's own dragging turns the watch, from 0 to 1. */
  dragAmount: number;
};

const HERO: Shot = {
  cameraX: 1.2,
  cameraY: 0.5,
  cameraZ: 5.4,
  targetZ: 0,
  shift: 0.18,
  offset: 0,
  lift: 0,
  zoom: 1,
  turn: 0,
  lightAngle: 0.4,
  brightness: 1,
  strapOpacity: 1,
  dragAmount: 0,
};

/** From above and the side, the layers cross the screen from corner to corner. */
const EXPLODED: Shot = {
  ...HERO,
  cameraX: 4,
  cameraY: 4.4,
  cameraZ: 4.5,
  targetZ: -0.1,
  shift: 0.15,
  offset: 0.04,
  lightAngle: 0.6,
  strapOpacity: 0,
};

const LANDSCAPE = {
  hero: HERO,
  face: {
    ...HERO,
    cameraX: -0.7,
    cameraY: -0.5,
    cameraZ: 2.7,
    shift: 0.2,
    lightAngle: 0.05,
  },
  exploded: EXPLODED,
  /** The open watch again from behind, where its wide caseback is in front. */
  backOpen: { ...EXPLODED, zoom: 0.92, turn: Math.PI },
  back: {
    ...HERO,
    cameraX: 0.9,
    cameraY: 0.4,
    cameraZ: 3.8,
    turn: Math.PI,
    lightAngle: -0.35,
    strapOpacity: 0,
  },
  final: { ...HERO, turn: Math.PI * 2, dragAmount: 1 },
} satisfies Record<string, Shot>;

export type ShotName = keyof typeof LANDSCAPE;

/** On an upright screen the watch stands in the middle, above the text. */
const UPRIGHT = { shift: 0, offset: 0, lift: 0.12 };
/** Seen from above, the open watch reaches up the screen instead of across. */
const UPRIGHT_EXPLODED = {
  ...EXPLODED,
  ...UPRIGHT,
  cameraX: 1.1,
  cameraY: 6.5,
  cameraZ: 5,
  zoom: 0.7,
};

const PORTRAIT: Record<ShotName, Shot> = {
  hero: { ...LANDSCAPE.hero, ...UPRIGHT, zoom: 0.83 },
  face: { ...LANDSCAPE.face, ...UPRIGHT, zoom: 0.64 },
  exploded: UPRIGHT_EXPLODED,
  backOpen: { ...UPRIGHT_EXPLODED, turn: LANDSCAPE.backOpen.turn },
  back: { ...LANDSCAPE.back, ...UPRIGHT, zoom: 0.62 },
  final: { ...LANDSCAPE.final, ...UPRIGHT, zoom: 0.83 },
};

/** Where the camera rests, for wide and for upright screens. */
export const SHOTS = { landscape: LANDSCAPE, portrait: PORTRAIT };
export type Orientation = keyof typeof SHOTS;

/**
 * Straps for the last scene; the first leather is the model's own. The
 * `thread` is a darker shade of its leather, like on the real watch. The wall
 * behind the watch takes the strap's colour: `wall` is its dark edge, `glow`
 * the light behind the watch and `mark` the minute track drawn on it.
 */
export const STRAP_COLORS = [
  {
    name: "burgundy",
    hex: "#5e3234",
    thread: "#2e1517",
    wall: "#14090a",
    glow: "#4a1f24",
    mark: "#b98a7d",
  },
  {
    name: "black",
    hex: "#23201f",
    thread: "#100e0d",
    wall: "#080808",
    glow: "#2e2c2b",
    mark: "#9a948c",
  },
  {
    name: "navy",
    hex: "#22324f",
    thread: "#0f1829",
    wall: "#080e1a",
    glow: "#1d3560",
    mark: "#8d9cbb",
  },
  {
    name: "forest",
    hex: "#2b4031",
    thread: "#131f17",
    wall: "#08110b",
    glow: "#1f4430",
    mark: "#8fa585",
  },
  {
    name: "cognac",
    hex: "#8f5630",
    thread: "#4a2814",
    wall: "#150c06",
    glow: "#5c3418",
    mark: "#c79a6b",
  },
] as const;

export type StrapColor = (typeof STRAP_COLORS)[number];
export type StrapColorName = StrapColor["name"];

/** The closed strap is a loop behind the dial. This is its middle, in metres. */
export const STRAP_LOOP_CENTER_Z = -0.035;
