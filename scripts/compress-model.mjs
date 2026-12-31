/**
 * Makes the watch quick to download.
 *
 * Common tools shrink a model by storing positions as small whole numbers and
 * scaling them back with the node. Our shaders draw patterns in millimetres of
 * the real watch, so here positions keep their unit and are only rounded: the
 * bits that nobody can see become zeros, and zeros compress to almost nothing.
 *
 * The pictures are saved again from the original, in the format that suits
 * each, after everything no part of the watch shows has been painted over.
 */
import {
  EXTMeshoptCompression,
  EXTTextureWebP,
} from "@gltf-transform/extensions";
import { reorder } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
import sharp from "sharp";

/** Rounding steps. Powers of two, because those leave the most zero bits. */
const PRECISION = {
  POSITION: 2 ** -20, // About a thousandth of a millimetre.
  NORMAL: 2 ** -12, // About a hundredth of a degree.
  TEXCOORD_0: 2 ** -14, // An eighth of a pixel of a 2048 texture.
};

/**
 * A normal map keeps slopes in its colours. WebP stores colour at half the
 * resolution, so here a JPEG in full colour is both smaller and more exact.
 */
const NORMAL_MAP_OPTIONS = {
  quality: 70,
  chromaSubsampling: "4:4:4",
  mozjpeg: true,
};
const WEBP_OPTIONS = { quality: 90, smartSubsample: true, effort: 6 };

/** Pixels kept around the used area, for the small versions drawn far away. */
const MARGIN = 32;

function roundAttributes(document) {
  for (const mesh of document.getRoot().listMeshes()) {
    for (const primitive of mesh.listPrimitives()) {
      for (const [semantic, step] of Object.entries(PRECISION)) {
        const accessor = primitive.getAttribute(semantic);
        accessor?.setArray(
          accessor.getArray().map((value) => Math.round(value / step) * step),
        );
      }
    }
  }
}

/** White where a part of the watch shows the texture, black elsewhere. */
function drawUsedArea(document, texture, { width, height }) {
  const triangles = [];
  for (const mesh of document.getRoot().listMeshes()) {
    for (const primitive of mesh.listPrimitives()) {
      const material = primitive.getMaterial();
      if (!material || !texture.listParents().includes(material)) continue;
      const uvs = primitive.getAttribute("TEXCOORD_0").getArray();
      const corners = Array.from(
        primitive.getIndices().getArray(),
        (index) =>
          `${(uvs[index * 2] * width).toFixed(1)} ${(uvs[index * 2 + 1] * height).toFixed(1)}`,
      );
      for (let i = 0; i < corners.length; i += 3) {
        triangles.push(`M${corners.slice(i, i + 3).join("L")}Z`);
      }
    }
  }
  return sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
        <rect width="100%" height="100%"/>
        <path d="${triangles.join("")}" fill="#fff"/>
      </svg>`,
    ),
    { unlimited: true },
  )
    .extractChannel(0)
    // In sharp, eroding is what makes the white area larger.
    .erode(MARGIN)
    .png()
    .toBuffer();
}

/** One flat colour costs almost nothing to store. */
async function paintOverUnused(document, texture) {
  // Saved in between, because sharp would remove the new channel as well.
  const opaque = await sharp(texture.getImage()).removeAlpha().png().toBuffer();
  const image = sharp(opaque);
  const usedArea = await drawUsedArea(document, texture, await image.metadata());
  const { channels } = await image.stats();
  const [r, g, b] = channels.map(({ mean }) => Math.round(mean));
  const cutOut = await image.joinChannel(usedArea).png().toBuffer();
  return sharp(cutOut).flatten({ background: { r, g, b } });
}

async function compressTextures(document) {
  const root = document.getRoot();
  const normalMaps = new Set(
    root.listMaterials().map((material) => material.getNormalTexture()),
  );
  for (const texture of root.listTextures()) {
    const image = await paintOverUnused(document, texture);
    if (normalMaps.has(texture)) {
      const jpeg = await image.jpeg(NORMAL_MAP_OPTIONS).toBuffer();
      texture.setImage(jpeg).setMimeType("image/jpeg");
    } else {
      const webp = await image.webp(WEBP_OPTIONS).toBuffer();
      texture.setImage(webp).setMimeType("image/webp");
    }
  }
  document.createExtension(EXTTextureWebP).setRequired(true);
}

/** Prepares the document; the writer then needs `meshopt.encoder`. */
export async function compressModel(document) {
  await compressTextures(document);
  roundAttributes(document);
  await document.transform(reorder({ encoder: MeshoptEncoder, target: "size" }));
  document
    .createExtension(EXTMeshoptCompression)
    .setRequired(true)
    .setEncoderOptions({
      method: EXTMeshoptCompression.EncoderMethod.QUANTIZE,
    });
}
