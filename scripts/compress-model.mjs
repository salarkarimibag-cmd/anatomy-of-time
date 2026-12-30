/**
 * Makes the watch quick to download.
 *
 * Common tools shrink a model by storing positions as small whole numbers and
 * scaling them back with the node. Our shaders draw patterns in millimetres of
 * the real watch, so here positions keep their unit and are only rounded: the
 * bits that nobody can see become zeros, and zeros compress to almost nothing.
 */
import { EXTMeshoptCompression } from "@gltf-transform/extensions";
import { reorder } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
import sharp from "sharp";

/** Rounding steps. Powers of two, because those leave the most zero bits. */
const PRECISION = {
  POSITION: 2 ** -20, // About a thousandth of a millimetre.
  NORMAL: 2 ** -12, // About a hundredth of a degree.
  TEXCOORD_0: 2 ** -14, // An eighth of a pixel of a 2048 texture.
};

/** Full colour, because a normal map keeps slopes in its colours. */
const JPEG_OPTIONS = {
  quality: 70,
  chromaSubsampling: "4:4:4",
  mozjpeg: true,
};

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

/** The original's own JPEGs stay as they are: saving them again only adds noise. */
async function compressPngTextures(document) {
  for (const texture of document.getRoot().listTextures()) {
    if (texture.getMimeType() !== "image/png") continue;
    const image = await sharp(texture.getImage())
      .removeAlpha()
      .jpeg(JPEG_OPTIONS)
      .toBuffer();
    texture.setImage(image).setMimeType("image/jpeg");
  }
}

/** Prepares the document; the writer then needs `meshopt.encoder`. */
export async function compressModel(document) {
  await compressPngTextures(document);
  roundAttributes(document);
  await document.transform(reorder({ encoder: MeshoptEncoder, target: "size" }));
  document
    .createExtension(EXTMeshoptCompression)
    .setRequired(true)
    .setEncoderOptions({
      method: EXTMeshoptCompression.EncoderMethod.QUANTIZE,
    });
}
