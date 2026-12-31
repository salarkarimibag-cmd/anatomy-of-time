/**
 * Splits the original watch model into named parts.
 *
 * The original is one mesh made of 274 loose pieces. This script finds the
 * pieces, sorts them into parts and writes a GLB with one node per part.
 * In the output the dial centre is the origin and +z points out of the dial,
 * so moving a part along z takes the watch apart. Hands point to 12 o'clock.
 * The result is compressed for the web by compress-model.mjs.
 *
 * Run: npm run model:split
 */
import { stat, writeFile } from "node:fs/promises";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { prune } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
import { compressModel } from "./compress-model.mjs";
import { redrawEngraving, toRingUv } from "./engraving.mjs";

const SOURCE = "assets/models/watch.glb";
const OUTPUT = "public/models/watch.glb";
/** Tells the loading dial how large the model is. */
const OUTPUT_INFO = "src/config/watchModel.json";

/** Measured on the original, in metres and radians. */
const DIAL_CENTER = [-0.00004, 0.0424, 0.0336];
const DIAL_TILT = 0.1757;

/** Wheels that turn on their own axis. Numbers are piece indices in the original mesh. */
const WHEEL_PIECES = {
  frontWheel1: [31],
  frontWheel2: [35],
  frontWheel3: [17],
  frontWheel4: [152],
  frontWheel5: [99],
  frontWheel6: [269],
  escapeWheel: [45],
  centreWheel: [259],
  centreWheelTop: [130],
  balance: [213],
  barrel: [138, 170],
  backWheel1: [117],
  backWheel2: [248],
  backWheel3: [254],
  backWheel4: [88, 178],
  backWheel5: [197],
};

/** Parts identified by eye, by the same piece indices. */
const PIECES_BY_PART = {
  ...WHEEL_PIECES,
  bezel: [240, 122],
  secondHand: [133],
  minuteHand: [134],
  hourHand: [161],
  dial: [150],
  frontGears: [67, 77, 79, 98, 207, 236],
  mainplate: [158],
  case: [218],
  crown: [53, 156, 206],
  backGears: [47, 211, 241, 257],
  rotor: [100, 173, 200],
  caseback: [271],
  casebackRing: [94],
};

/** Everything inside this cylinder that is not listed above is movement. */
const MOVEMENT_RADIUS = 0.016;
const MOVEMENT_BACK = -0.008;
/** Depths that separate the layers of the movement, front to back. */
const FRONT_BRIDGE_BACK = 0.00115;
const MAINPLATE_DEPTH = -0.001;
const BACK_BRIDGE_FRONT = -0.00635;

/** Every stitch of the strap has one of these numbers of triangles. */
const STITCH_TRIANGLES = new Set([192, 880]);

/** Rounding of the thread's normals: about half a degree. */
const THREAD_NORMAL_STEP = 2 ** -7;

/** Radius of each hand's round hub, used to find its pivot. */
const HUB_RADIUS = {
  secondHand: 0.000701,
  minuteHand: 0.000829,
  hourHand: 0.001123,
};
/** Parts that also keep the original's own roughness. The site draws the others'. */
const PAINTED_PARTS = new Set(["dial", "hourHand", "minuteHand", "secondHand"]);
/** The ring's flat colour in the original texture (238 of 255), in linear light. */
const RING_COLOR = [0.855, 0.855, 0.855, 1];
/** Centre of the rotor's bearing, in dial space. The rotor turns around it. */
const ROTOR_PIVOT = [0.00011, 0.00034, 0];
/** Vertices beyond this share of a hand's length count as its tip. */
const TIP_THRESHOLD = 0.97;

const partByPiece = new Map(
  Object.entries(PIECES_BY_PART).flatMap(([part, pieces]) =>
    pieces.map((piece) => [piece, part]),
  ),
);

function rotate([x, y], angle) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return [x * cos - y * sin, x * sin + y * cos];
}

/** Rotates every vector of a flat xyz array around x, after moving `center` to the origin. */
function toDialSpace(array, center) {
  const result = new Float32Array(array.length);
  for (let i = 0; i < array.length; i += 3) {
    const [y, z] = rotate(
      [array[i + 1] - center[1], array[i + 2] - center[2]],
      DIAL_TILT,
    );
    result.set([array[i] - center[0], y, z], i);
  }
  return result;
}

/** For every vertex, the first vertex at the same place. */
function findTwins(positions) {
  const firstVertexAt = new Map();
  return Uint32Array.from({ length: positions.length / 3 }, (_, i) => {
    const key = positions.subarray(i * 3, i * 3 + 3).join();
    if (!firstVertexAt.has(key)) firstVertexAt.set(key, i);
    return firstVertexAt.get(key);
  });
}

/** Groups triangles that share vertex positions (union-find). */
function findPieces(positions, indices) {
  const parent = findTwins(positions);

  const findRoot = (vertex) => {
    while (parent[vertex] !== vertex) {
      parent[vertex] = parent[parent[vertex]];
      vertex = parent[vertex];
    }
    return vertex;
  };

  for (let i = 0; i < indices.length; i += 3) {
    const root = findRoot(indices[i]);
    parent[findRoot(indices[i + 1])] = root;
    parent[findRoot(indices[i + 2])] = root;
  }

  const pieces = new Map();
  for (let i = 0; i < indices.length; i += 3) {
    const root = findRoot(indices[i]);
    if (!pieces.has(root)) pieces.set(root, []);
    pieces.get(root).push(indices[i], indices[i + 1], indices[i + 2]);
  }
  return [...pieces.values()];
}

/**
 * Stitches are thinner than a millimetre and matt, so they need no hard edges:
 * vertices at the same place become one, with the average of their normals.
 */
function smoothThread(source, indices) {
  const twins = findTwins(source.positions);
  const sums = new Float32Array(source.normals.length);
  for (const index of new Set(indices)) {
    for (let axis = 0; axis < 3; axis++) {
      sums[twins[index] * 3 + axis] += source.normals[index * 3 + axis];
    }
  }
  const normals = sums.map((value, i) => {
    const start = i - (i % 3);
    const length = Math.hypot(...sums.subarray(start, start + 3));
    if (length === 0) return 0;
    return Math.round(value / length / THREAD_NORMAL_STEP) * THREAD_NORMAL_STEP;
  });
  return {
    source: { ...source, normals, uvs: null, material: null },
    indices: indices.map((index) => twins[index]),
  };
}

function getBounds(positions, indices) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const index of indices) {
    for (let axis = 0; axis < 3; axis++) {
      const value = positions[index * 3 + axis];
      min[axis] = Math.min(min[axis], value);
      max[axis] = Math.max(max[axis], value);
    }
  }
  return { min, max };
}

function choosePart(pieceIndex, indices) {
  const listedPart = partByPiece.get(pieceIndex);
  if (listedPart) return listedPart;

  const { min, max } = getBounds(bodySource.positions, indices);
  const radius = Math.hypot((min[0] + max[0]) / 2, (min[1] + max[1]) / 2);
  if (radius > MOVEMENT_RADIUS || min[2] < MOVEMENT_BACK) {
    return STITCH_TRIANGLES.has(indices.length / 3) ? "stitching" : "strap";
  }
  if (min[2] > FRONT_BRIDGE_BACK) return "frontBridge";
  if (min[2] > MAINPLATE_DEPTH) return "frontGears";
  return max[2] > BACK_BRIDGE_FRONT ? "backGears" : "backBridge";
}

/** Moves a part's axle to the origin and returns where it was. */
function centreOnPivot(positions, pivot) {
  for (let i = 0; i < positions.length; i++) {
    positions[i] -= pivot[i % 3];
  }
  return pivot;
}

/** A wheel is round, so its axle is in the middle of its bounds. */
function findAxle({ min, max }) {
  return [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, 0];
}

/** Moves a hand's pivot to the origin, turns it to 12 o'clock and returns the pivot. */
function alignHand(positions, normals, hubRadius) {
  const points = [];
  for (let i = 0; i < positions.length; i += 3) {
    points.push([positions[i], positions[i + 1]]);
  }
  const length = Math.max(...points.map(([x, y]) => Math.hypot(x, y)));
  const tip = points.filter(
    ([x, y]) => Math.hypot(x, y) > length * TIP_THRESHOLD,
  );
  const tipAngles = tip.map(([x, y]) => Math.atan2(y, x));
  const direction = (Math.min(...tipAngles) + Math.max(...tipAngles)) / 2;
  const toTwelve = Math.PI / 2 - direction;

  // The hub is the only part of the hand this close to the dial centre.
  const hub = points
    .filter(([x, y]) => Math.hypot(x, y) < hubRadius * 2)
    .map((point) => rotate(point, toTwelve));
  const hubX = hub.map(([x]) => x);
  const pivotX = (Math.min(...hubX) + Math.max(...hubX)) / 2;
  const pivotY = Math.min(...hub.map(([, y]) => y)) + hubRadius;

  for (let i = 0; i < positions.length; i += 3) {
    const [x, y] = rotate([positions[i], positions[i + 1]], toTwelve);
    positions[i] = x - pivotX;
    positions[i + 1] = y - pivotY;
    [normals[i], normals[i + 1]] = rotate(
      [normals[i], normals[i + 1]],
      toTwelve,
    );
  }
  return [...rotate([pivotX, pivotY], -toTwelve), 0];
}

const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder });
const document = await io.read(SOURCE);
const root = document.getRoot();
const [buffer] = root.listBuffers();
const [scene] = root.listScenes();
const sourceNodes = root.listNodes();
const [body, backCrystal] = sourceNodes[0].getMesh().listPrimitives();
const [crystal] = sourceNodes[1].getMesh().listPrimitives();

function addPart(name, source, indices) {
  const newIndexByOld = new Map();
  const newIndices = indices.map((index) => {
    if (!newIndexByOld.has(index)) newIndexByOld.set(index, newIndexByOld.size);
    return newIndexByOld.get(index);
  });
  const pick = (array, size) =>
    Float32Array.from(
      [...newIndexByOld.keys()].flatMap((index) => [
        ...array.subarray(index * size, (index + 1) * size),
      ]),
    );

  const positions = pick(source.positions, 3);
  const normals = pick(source.normals, 3);
  const node = document.createNode(name);
  if (HUB_RADIUS[name]) {
    node.setTranslation(alignHand(positions, normals, HUB_RADIUS[name]));
  }
  if (name === "rotor") {
    node.setTranslation(centreOnPivot(positions, ROTOR_PIVOT));
  }
  if (name === "crown") {
    // The crown turns around the x axis, so only y and z need centring.
    const { min, max } = getBounds(positions, newIndices);
    const axle = [0, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
    node.setTranslation(centreOnPivot(positions, axle));
  }
  if (WHEEL_PIECES[name]) {
    const axle = findAxle(getBounds(positions, newIndices));
    node.setTranslation(centreOnPivot(positions, axle));
  }

  const accessor = (type, array) =>
    document.createAccessor().setType(type).setArray(array).setBuffer(buffer);
  const primitive = document
    .createPrimitive()
    .setIndices(accessor("SCALAR", Uint32Array.from(newIndices)))
    .setAttribute("POSITION", accessor("VEC3", positions))
    .setAttribute("NORMAL", accessor("VEC3", normals))
    .setMaterial(source.material);
  if (source.uvs) {
    primitive.setAttribute("TEXCOORD_0", accessor("VEC2", pick(source.uvs, 2)));
  }

  scene.addChild(node.setMesh(document.createMesh(name).addPrimitive(primitive)));
}

function readPrimitive(primitive) {
  return {
    positions: toDialSpace(
      primitive.getAttribute("POSITION").getArray(),
      DIAL_CENTER,
    ),
    normals: toDialSpace(primitive.getAttribute("NORMAL").getArray(), [0, 0, 0]),
    uvs: primitive.getAttribute("TEXCOORD_0").getArray(),
    indices: primitive.getIndices().getArray(),
    material: primitive.getMaterial(),
  };
}

const bodySource = readPrimitive(body);
const pieces = findPieces(
  body.getAttribute("POSITION").getArray(),
  bodySource.indices,
);
const indicesByPart = new Map();
pieces.forEach((indices, pieceIndex) => {
  const part = choosePart(pieceIndex, indices);
  indicesByPart.set(part, [...(indicesByPart.get(part) ?? []), ...indices]);
});

// Each material keeps only the pictures that the site shows. The original's
// shadows were baked with the watch closed and the hands at 10:09, so on parts
// that move they would be wrong; only the strap keeps them.
const strapSource = {
  ...bodySource,
  material: bodySource.material.clone().setName("strap"),
};
const paintedSource = {
  ...bodySource,
  material: bodySource.material
    .clone()
    .setName("painted")
    .setNormalTexture(null)
    .setOcclusionTexture(null),
};
const metalSource = {
  ...bodySource,
  material: paintedSource.material
    .clone()
    .setName("metal")
    .setMetallicRoughnessTexture(null),
};
const shadingTexture = bodySource.material.getOcclusionTexture();
const engraving = document
  .createTexture("engraving")
  .setMimeType("image/png")
  .setImage(await redrawEngraving(shadingTexture.getImage()));
const ringUvs = new Float32Array(bodySource.uvs.length);
for (let i = 0; i < ringUvs.length; i += 2) {
  ringUvs.set(toRingUv(bodySource.uvs[i], bodySource.uvs[i + 1]), i);
}
// The ring is one plain colour, so it needs neither a colour nor a normal map.
const ringSource = {
  ...bodySource,
  uvs: ringUvs,
  material: bodySource.material
    .clone()
    .setName("casebackRing")
    .setBaseColorTexture(null)
    .setBaseColorFactor(RING_COLOR)
    .setNormalTexture(null)
    .setOcclusionTexture(null)
    .setMetallicRoughnessTexture(engraving),
};

function chooseSource(part) {
  if (part === "casebackRing") return ringSource;
  if (part === "strap") return strapSource;
  return PAINTED_PARTS.has(part) ? paintedSource : metalSource;
}

// The site gives the thread and the glass materials of their own.
const thread = smoothThread(bodySource, indicesByPart.get("stitching"));
addPart("stitching", thread.source, thread.indices);
indicesByPart.delete("stitching");
for (const [part, indices] of indicesByPart) {
  addPart(part, chooseSource(part), indices);
}
for (const [name, primitive] of Object.entries({ crystal, backCrystal })) {
  const source = { ...readPrimitive(primitive), material: null };
  addPart(name, source, [...source.indices]);
}

sourceNodes.forEach((node) => node.dispose());
// Only the original glass used it, and its texture would stay in the file.
document.disposeExtension("KHR_materials_transmission");
await document.transform(prune());
await compressModel(document);
await io.write(OUTPUT, document);
const { size: bytes } = await stat(OUTPUT);
await writeFile(OUTPUT_INFO, `${JSON.stringify({ bytes }, null, 2)}\n`);

console.table(
  root.listNodes().map((node) => ({
    part: node.getName(),
    triangles:
      node.getMesh().listPrimitives()[0].getIndices().getCount() / 3,
  })),
);
