/**
 * Draws the grain of the strap's leather as a seamless tile.
 *
 * The original model has no leather relief at all. Real grain is a net of
 * creases around small uneven pebbles, so this draws a Voronoi pattern with
 * bent edges, adds pores and saves the result for the strap's shader:
 * red and green hold the slope of the surface, blue holds its height.
 * A small piece of it, lit from above, becomes the picture on the colour buttons.
 *
 * Run: npm run model:leather
 */
import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const OUTPUT_FOLDER = "public/textures";
const OUTPUT = `${OUTPUT_FOLDER}/leather-grain.jpg`;
/** The grain is drawn at this size. */
const SIZE = 768;
/**
 * The saved tile is smaller, to download faster: on screen it never covers this
 * many pixels. A border copied from the opposite side is resized along with it,
 * so that the tile's edges still meet.
 */
const OUTPUT_SIZE = 512;
const BORDER = 12;

const SWATCH_OUTPUT = `${OUTPUT_FOLDER}/leather-swatch.jpg`;
/** Large enough for a button on a phone with three pixels per CSS pixel. */
const SWATCH_SIZE = 144;
/** The picture shows this share of the tile, so that the grain looks fine. */
const SWATCH_SHARE = 0.5;
/** How strongly the slopes catch the light, and how dark the creases are. */
const SWATCH_LIGHT = 0.09;
const SWATCH_CREASES = 0.14;

const JPEG_OPTIONS = {
  quality: 72,
  chromaSubsampling: "4:4:4",
  mozjpeg: true,
};

/** Pebbles along one side of the tile. */
const PEBBLES = 34;
/** Width of a crease, as a share of a pebble. */
const CREASE_WIDTH = 0.34;
/** How far creases are bent from straight lines, as a share of a pebble. */
const BEND = 0.32;
/** Creases are deep in some places and almost gone in others. */
const SHALLOWEST_CREASE = 0.35;
const PORE_DEPTH = 0.1;
/** Keeps the centres of two pebbles from meeting, which would leave a dark spot. */
const PEBBLE_MARGIN = 0.15;
/** Turns height differences between pixels into a slope from -1 to 1. */
const SLOPE = 5;

/** The same pseudo-random number, from 0 to 1, for the same cell every time. */
function random(x, y, seed) {
  let hash = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  hash = Math.imul(hash + Math.imul(seed, 2147483647), 1274126177);
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
  return ((hash ^ (hash >>> 16)) >>> 0) / 2 ** 32;
}

/** Where a pebble's centre lies inside its cell, along one axis. */
function getCentre(x, y, seed) {
  return PEBBLE_MARGIN + (1 - 2 * PEBBLE_MARGIN) * random(x, y, seed);
}

function smoothstep(from, to, value) {
  const t = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
}

/** Soft noise from 0 to 1. `cells` per side, and it repeats at the tile's edge. */
function noise(u, v, cells, seed) {
  const x = u * cells;
  const y = v * cells;
  const left = Math.floor(x);
  const top = Math.floor(y);
  const mixX = smoothstep(0, 1, x - left);
  const mixY = smoothstep(0, 1, y - top);
  const corner = (dx, dy) => random(wrap(left + dx, cells), wrap(top + dy, cells), seed);
  const upper = corner(0, 0) * (1 - mixX) + corner(1, 0) * mixX;
  const lower = corner(0, 1) * (1 - mixX) + corner(1, 1) * mixX;
  return upper * (1 - mixY) + lower * mixY;
}

function wrap(value, size) {
  return ((value % size) + size) % size;
}

/** Height of the pebbles at a point: 0 in a crease, about 1 on top. */
function getPebbles(u, v) {
  const x = u * PEBBLES + (noise(u, v, PEBBLES * 2, 1) - 0.5) * 2 * BEND;
  const y = v * PEBBLES + (noise(u, v, PEBBLES * 2, 2) - 0.5) * 2 * BEND;
  let nearest = Infinity;
  let second = Infinity;
  let top = 0;
  for (let row = Math.floor(y) - 1; row <= Math.floor(y) + 1; row++) {
    for (let column = Math.floor(x) - 1; column <= Math.floor(x) + 1; column++) {
      const cellX = wrap(column, PEBBLES);
      const cellY = wrap(row, PEBBLES);
      const distance = Math.hypot(
        column + getCentre(cellX, cellY, 3) - x,
        row + getCentre(cellX, cellY, 4) - y,
      );
      if (distance < nearest) {
        second = nearest;
        nearest = distance;
        top = 0.8 + 0.2 * random(cellX, cellY, 5);
      } else if (distance < second) {
        second = distance;
      }
    }
  }
  return top * smoothstep(0, CREASE_WIDTH, second - nearest);
}

function getHeight(u, v) {
  const depth =
    SHALLOWEST_CREASE + (1 - SHALLOWEST_CREASE) * noise(u, v, 7, 6);
  const pores = noise(u, v, PEBBLES * 7, 7) * PORE_DEPTH;
  return 1 - (1 - getPebbles(u, v)) * depth - pores;
}

const heights = new Float32Array(SIZE * SIZE);
for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    heights[y * SIZE + x] = getHeight(x / SIZE, y / SIZE);
  }
}

const heightAt = (x, y) => heights[wrap(y, SIZE) * SIZE + wrap(x, SIZE)];
const toByte = (value) => Math.round(Math.min(Math.max(value, 0), 1) * 255);
const pixels = Buffer.alloc(SIZE * SIZE * 3);
const swatchCut = SIZE * SWATCH_SHARE;
const swatch = Buffer.alloc(swatchCut * swatchCut);
for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    const slopeX = (heightAt(x - 1, y) - heightAt(x + 1, y)) * SLOPE;
    const slopeY = (heightAt(x, y - 1) - heightAt(x, y + 1)) * SLOPE;
    pixels.set(
      [
        toByte(slopeX / 2 + 0.5),
        toByte(slopeY / 2 + 0.5),
        toByte(heightAt(x, y)),
      ],
      (y * SIZE + x) * 3,
    );
    if (x < swatchCut && y < swatchCut) {
      // Middle grey leaves the colour under the picture as it is.
      const light = 0.5 - slopeY * SWATCH_LIGHT;
      const shade = (1 - heightAt(x, y)) * SWATCH_CREASES;
      swatch[y * swatchCut + x] = toByte(light - shade);
    }
  }
}

await mkdir(OUTPUT_FOLDER, { recursive: true });
const { data: bordered, info } = await sharp(pixels, {
  raw: { width: SIZE, height: SIZE, channels: 3 },
})
  .extend({
    top: BORDER,
    bottom: BORDER,
    left: BORDER,
    right: BORDER,
    extendWith: "repeat",
  })
  .raw()
  .toBuffer({ resolveWithObject: true });
const outputBorder = (BORDER * OUTPUT_SIZE) / SIZE;
await sharp(bordered, { raw: info })
  .resize(OUTPUT_SIZE + 2 * outputBorder)
  .extract({
    left: outputBorder,
    top: outputBorder,
    width: OUTPUT_SIZE,
    height: OUTPUT_SIZE,
  })
  .jpeg(JPEG_OPTIONS)
  .toFile(OUTPUT);
await sharp(swatch, {
  raw: { width: swatchCut, height: swatchCut, channels: 1 },
})
  .resize(SWATCH_SIZE)
  .jpeg({ quality: JPEG_OPTIONS.quality, mozjpeg: true })
  .toFile(SWATCH_OUTPUT);
