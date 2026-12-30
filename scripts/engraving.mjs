/**
 * Redraws the engraved ring of the caseback at a higher resolution.
 *
 * In the original texture the whole ring is about 600 pixels wide and JPEG
 * compression has blurred its letters. The ring has only two finishes, polished
 * letters on a satin face, so after enlarging the picture every pixel can be
 * snapped to one of the two. That gives clean edges and removes the noise.
 */
import sharp from "sharp";

/** Square around the ring in the original texture, in pixels. */
const RING_AREA = { left: 870, top: 720, width: 620, height: 620 };
const SOURCE_SIZE = 2048;
const OUTPUT_SIZE = 2048;

/** Centre and edges of the engraved face, in pixels of the original texture. */
const RING_CENTER = { x: 1177, y: 1030 };
const FACE_INNER_RADIUS = 165;
const FACE_OUTER_RADIUS = 243;

/** Levels of the roughness channel, from 0 (mirror) to 255 (matt). */
const RIM_ROUGHNESS = 26;
const FACE_ROUGHNESS = 90;
const LETTER_ROUGHNESS = 8;
/** Source levels between which a letter's edge fades into the face. */
const EDGE_DARK = 22;
const EDGE_LIGHT = 32;
const METALNESS = 229;

/** Rounds off the staircase that enlarging leaves on the letters. */
const SMOOTHING = 3;
const JPEG_OPTIONS = {
  quality: 80,
  chromaSubsampling: "4:4:4",
  mozjpeg: true,
};

const CHANNELS = 3;

/** Maps texture coordinates of the full texture to the enlarged ring. */
export function toRingUv(u, v) {
  return [
    (u * SOURCE_SIZE - RING_AREA.left) / RING_AREA.width,
    (v * SOURCE_SIZE - RING_AREA.top) / RING_AREA.height,
  ];
}

function getRoughness(level, radius) {
  if (radius < FACE_INNER_RADIUS || radius > FACE_OUTER_RADIUS) {
    return RIM_ROUGHNESS;
  }
  const share = (level - EDGE_DARK) / (EDGE_LIGHT - EDGE_DARK);
  const face = Math.min(Math.max(share, 0), 1);
  return LETTER_ROUGHNESS + (FACE_ROUGHNESS - LETTER_ROUGHNESS) * face;
}

/** Takes the original occlusion/roughness/metalness image, returns a JPEG. */
export async function redrawEngraving(image) {
  const pixels = await sharp(image)
    .extract(RING_AREA)
    .resize(OUTPUT_SIZE, OUTPUT_SIZE, { kernel: "cubic" })
    .blur(SMOOTHING)
    .raw()
    .toBuffer();
  const scale = RING_AREA.width / OUTPUT_SIZE;

  for (let i = 0; i < pixels.length; i += CHANNELS) {
    const pixel = i / CHANNELS;
    const x = (pixel % OUTPUT_SIZE) * scale + RING_AREA.left - RING_CENTER.x;
    const y =
      Math.floor(pixel / OUTPUT_SIZE) * scale + RING_AREA.top - RING_CENTER.y;
    pixels[i + 1] = getRoughness(pixels[i + 1], Math.hypot(x, y));
    pixels[i + 2] = METALNESS;
  }

  return sharp(pixels, {
    raw: { width: OUTPUT_SIZE, height: OUTPUT_SIZE, channels: CHANNELS },
  })
    .jpeg(JPEG_OPTIONS)
    .toBuffer();
}
