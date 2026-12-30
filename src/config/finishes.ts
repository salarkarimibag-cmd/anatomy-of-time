/** How the surface of a part has been worked, as in real watchmaking. */
export type Finish = {
  /**
   * `stripes`: Geneva stripes on bridges. `turned`: circular brushing around
   * the part's centre. `pearls`: rows of small brushed circles.
   * `grooves`: fine rings, as on the dial. `domed`: turned and slightly round.
   * `case`: brushed around the dial, and lengthwise on the lugs. `bezel`: like
   * `turned`, but on a sloping ring.
   */
  pattern?:
    | "stripes"
    | "turned"
    | "pearls"
    | "grooves"
    | "domed"
    | "case"
    | "bezel";
  /** The way the worked face points. `z`, out of the dial, when left out. */
  axis?: "x" | "z";
  /**
   * Where the colour comes from. `metals`: steel, gold or ruby, whichever the
   * texture is closest to, so its noise disappears. `engraved`: the same, but
   * dark lettering stays. `texture`: the model's own maps. `etched`: the same,
   * with the polished letters darkened so they read from every angle.
   */
  color: "metals" | "engraved" | "texture" | "etched";
  roughness: number;
  /** Darkens the metal, like a dark plating. White when left out. */
  tint?: string;
  /** Bearings of ruby: centre and radius in mm, measured on the part. */
  jewels?: readonly { x: number; y: number; radius: number }[];
  /** Closer to the centre than this, in mm, the part is painted like the dial. */
  paintedRadius?: number;
};

const POLISHED: Finish = { color: "metals", roughness: 0.14 };
const SATIN: Finish = { color: "metals", roughness: 0.3 };
/** A little darker than the wheels and the dial, so all three stay apart. */
const BRIDGE: Finish = {
  pattern: "stripes",
  color: "metals",
  roughness: 0.26,
  tint: "#cbc7c1",
};
const WHEEL: Finish = { pattern: "turned", color: "metals", roughness: 0.24 };
/** Dark, so the bright wheels stand out against it. */
const PLATE: Finish = {
  pattern: "pearls",
  color: "metals",
  roughness: 0.34,
  tint: "#8a8784",
};

/** Finish of each part. Wheels are not listed: they all use WHEEL_FINISH. */
export const PART_FINISHES: Partial<Record<string, Finish>> = {
  case: { pattern: "case", color: "metals", roughness: 0.28 },
  crown: { pattern: "domed", axis: "x", color: "metals", roughness: 0.2 },
  bezel: {
    pattern: "bezel",
    color: "engraved",
    roughness: 0.18,
    paintedRadius: 18.35,
  },
  casebackRing: { pattern: "turned", color: "etched", roughness: 1 },
  caseback: PLATE,
  mainplate: PLATE,
  frontBridge: {
    ...BRIDGE,
    jewels: [
      { x: -0.55, y: -5.37, radius: 0.35 },
      { x: -0.5, y: -8.69, radius: 0.35 },
      { x: -3.58, y: -6.17, radius: 0.56 },
    ],
  },
  backBridge: {
    ...BRIDGE,
    jewels: [
      { x: 4.77, y: -5.26, radius: 0.69 },
      { x: 6.01, y: 2.35, radius: 0.42 },
      { x: 3.14, y: 1.94, radius: 0.31 },
    ],
  },
  frontGears: POLISHED,
  backGears: SATIN,
  /** Turned, not striped, so it stands apart from the striped bridge below. */
  rotor: { pattern: "turned", color: "engraved", roughness: 0.26 },
  dial: { pattern: "grooves", color: "texture", roughness: 1 },
  hourHand: { color: "texture", roughness: 1 },
  minuteHand: { color: "texture", roughness: 1 },
  secondHand: { color: "texture", roughness: 1 },
};
export const WHEEL_FINISH = WHEEL;
