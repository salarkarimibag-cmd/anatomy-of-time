/**
 * Draws the engraving on the strap's buckle.
 *
 * In the original model these letters are only 14 pixels high, too few to read.
 * The same model has the logo in clean print on its dial, so this enlarges that
 * one and sharpens its edges: white where the metal is cut away, black elsewhere.
 *
 * Run: npm run model:engraving
 */
import { mkdir } from "node:fs/promises";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import sharp from "sharp";

const MODEL = "assets/models/watch.glb";
const OUTPUT_FOLDER = "public/textures";
const OUTPUT = `${OUTPUT_FOLDER}/buckle-engraving.png`;

/** Where the dial's logo lies in the model's colour texture, in pixels. */
const LOGO = { left: 390, top: 880, width: 86, height: 30 };
/** The picture covers 8.4 x 2.4 mm of the buckle, at 60 pixels per mm. */
const WIDTH = 504;
const HEIGHT = 144;
const LETTERS_WIDTH = 444;
/** Smooths away the steps between the enlarged pixels. */
const SMOOTHING = 3;
/** Makes the soft edge of a letter this many times steeper around mid-grey. */
const CONTRAST = 5;
const MID_GREY = 128;

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const document = await io.read(MODEL);
const colors = document
  .getRoot()
  .listMaterials()
  .find((material) => material.getBaseColorTexture())
  .getBaseColorTexture();

const logo = await sharp(colors.getImage())
  .extract(LOGO)
  .greyscale()
  .negate()
  .normalise()
  .toBuffer();
const letters = await sharp(logo)
  .trim({ background: "black", threshold: 100 })
  .resize({ width: LETTERS_WIDTH, kernel: "cubic" })
  .toBuffer({ resolveWithObject: true });

const marginX = (WIDTH - LETTERS_WIDTH) / 2;
const marginY = HEIGHT - letters.info.height;
const enlarged = await sharp(letters.data)
  .extend({
    left: marginX,
    right: marginX,
    top: Math.floor(marginY / 2),
    bottom: Math.ceil(marginY / 2),
    background: "black",
  })
  .toBuffer();

await mkdir(OUTPUT_FOLDER, { recursive: true });
await sharp(enlarged)
  .blur(SMOOTHING)
  .linear(CONTRAST, MID_GREY * (1 - CONTRAST))
  .greyscale()
  .png({ compressionLevel: 9 })
  .toFile(OUTPUT);
