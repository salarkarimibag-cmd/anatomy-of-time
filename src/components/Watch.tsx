"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useTexture } from "@react-three/drei";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import {
  RepeatWrapping,
  Texture,
  Vector3,
  type BufferGeometry,
  type Group,
  type Mesh,
  type MeshStandardMaterial,
} from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { PART_FINISHES, WHEEL_FINISH } from "@/config/finishes";
import {
  BUCKLE_ENGRAVING_URL,
  GEAR_MOTIONS,
  LAYER_NAMES,
  LEATHER_GRAIN_URL,
  STRAP_LOOP_CENTER_Z,
  WATCH_LAYERS,
  WATCH_MODEL_URL,
  WATCH_SCALE,
  type LayerName,
} from "@/config/scene";
import { contactUniforms, measureSurroundings } from "@/lib/contactShadows";
import { useContextRestores } from "@/lib/contextRestores";
import { reportProgress } from "@/lib/loadState";
import { createFinish } from "@/lib/metalFinish";
import { stage } from "@/lib/stage";
import {
  createLeather,
  strapDepthMaterial,
  threadMaterial,
} from "@/lib/strapLeather";
import { Gear } from "./Gear";
import { PART_MATERIALS } from "./partMaterials";
import { WatchHands } from "./WatchHands";

/** Keeps textures sharp on surfaces seen at an angle. three.js defaults to 1. */
Texture.DEFAULT_ANISOTROPY = 8;

/** While it fades, the strap is drawn after its own depth, and both after the glass. */
const STRAP_DEPTH_ORDER = 1;
const STRAP_ORDER = 2;

/** The parts stop touching once the glass has moved this share of its way. */
const CONTACT_ENDS = 0.3;

/** Middle of the strap's loop, once the watch is scaled up. */
const LOOP_CENTER_Z = STRAP_LOOP_CENTER_Z * WATCH_SCALE;

type LayerPart = (typeof WATCH_LAYERS)[LayerName]["parts"][number];
type HandName = "hourHand" | "minuteHand" | "secondHand";
type StandardMesh = Mesh<BufferGeometry, MeshStandardMaterial>;
type WatchNodes = Record<LayerPart | HandName | "strap" | "stitching", StandardMesh>;

/** Everything but the glass, which casts no shadow, and the hands, which move. */
const TOUCHING_PARTS = LAYER_NAMES.flatMap(
  (name): readonly LayerPart[] => WATCH_LAYERS[name].parts,
).filter((part) => !PART_MATERIALS[part]);

/** The glass keeps its place in the order: it is drawn after all solid parts. */
const SOLID_LAYERS = LAYER_NAMES.filter((name) => {
  const parts: readonly LayerPart[] = WATCH_LAYERS[name].parts;
  return parts.every((part) => !PART_MATERIALS[part]);
});

const cameraInWatch = new Vector3();

/** Gives every metal part its finish. */
function finishParts(nodes: WatchNodes): WatchNodes {
  const finished = { ...nodes };
  for (const part of Object.keys(nodes) as (keyof WatchNodes)[]) {
    const finish =
      PART_FINISHES[part] ?? (GEAR_MOTIONS[part] && WHEEL_FINISH);
    if (!finish) continue;
    finished[part] = nodes[part].clone();
    finished[part].material = createFinish(nodes[part].material, finish);
  }
  return finished;
}

export function Watch() {
  const gltf = useLoader(
    GLTFLoader,
    WATCH_MODEL_URL,
    (loader) => loader.setMeshoptDecoder(MeshoptDecoder),
    reportProgress,
  );
  const nodes = useMemo(
    () => finishParts(gltf.nodes as unknown as WatchNodes),
    [gltf.nodes],
  );
  const turnRef = useRef<Group>(null);
  const watchRef = useRef<Group>(null);
  const rotorRef = useRef<Mesh>(null);
  const layerRefs = useRef(new Map<LayerName, Group>());
  const strapRef = useRef<Group>(null);
  const strapDepthRef = useRef<Group>(null);

  const gl = useThree((state) => state.gl);
  const contextRestores = useContextRestores();
  useLayoutEffect(
    () => measureSurroundings(gl, TOUCHING_PARTS.map((part) => nodes[part])),
    [gl, nodes, contextRestores],
  );

  const grain = useTexture(LEATHER_GRAIN_URL, (texture) => {
    texture.wrapS = texture.wrapT = RepeatWrapping;
  });
  const engraving = useTexture(BUCKLE_ENGRAVING_URL);
  const leather = useMemo(
    () => createLeather(nodes.strap.material, grain, engraving),
    [nodes, grain, engraving],
  );

  useFrame(({ camera }) => {
    const { view, drag, lean, rotor, spin } = stage;

    if (turnRef.current) {
      const { rotation, position } = turnRef.current;
      rotation.set(
        drag.pitch * view.dragAmount,
        spin.angle + drag.yaw * view.dragAmount,
        0,
      );
      // Turns around the middle of the strap's loop. Around the dial, the strap
      // would swing across the text and out of the picture.
      position.set(0, 0, -LOOP_CENTER_Z).applyEuler(rotation);
      position.z += LOOP_CENTER_Z;
      // The camera looks slightly from the side. Moving away along its line of
      // sight keeps the watch in the middle of the picture.
      position.x += (position.z * view.cameraX) / view.cameraZ;
    }
    if (watchRef.current) {
      watchRef.current.rotation.set(lean.pitch, view.turn + lean.yaw, 0);
      watchRef.current.updateWorldMatrix(true, false);
      contactUniforms.sceneToWatch.value
        .copy(watchRef.current.matrixWorld)
        .invert();
    }
    const opened = stage.layers.crystal / WATCH_LAYERS.crystal.explodedZ;
    contactUniforms.contact.value = Math.max(1 - opened / CONTACT_ENDS, 0);
    rotorRef.current?.rotation.set(0, 0, rotor.angle);

    layerRefs.current.forEach((layer, name) => {
      layer.position.z = stage.layers[name];
    });

    // Nearest layer first, so the graphics card can skip the metal hidden behind
    // it. The layers share one origin, so three.js cannot tell which is nearer.
    cameraInWatch
      .copy(camera.position)
      .applyMatrix4(contactUniforms.sceneToWatch.value);
    const isSeenFromBehind = cameraInWatch.z < 0;
    SOLID_LAYERS.forEach((name, index) => {
      const layer = layerRefs.current.get(name);
      if (!layer) return;
      // From 1 up, because the wall behind the watch is drawn at 0.
      layer.renderOrder = isSeenFromBehind
        ? SOLID_LAYERS.length - index
        : index + 1;
    });

    if (strapRef.current) {
      strapRef.current.visible = view.strapOpacity > 0;
      for (const { material } of strapRef.current.children as StandardMesh[]) {
        material.opacity = view.strapOpacity;
      }
    }
    if (strapDepthRef.current) {
      strapDepthRef.current.visible =
        view.strapOpacity > 0 && view.strapOpacity < 1;
    }
  });

  return (
    <group ref={turnRef}>
      <group ref={watchRef} scale={WATCH_SCALE}>
        <group ref={strapDepthRef}>
          {[nodes.strap, nodes.stitching].map(({ name, geometry }) => (
            <mesh
              key={name}
              geometry={geometry}
              material={strapDepthMaterial}
              renderOrder={STRAP_DEPTH_ORDER}
            />
          ))}
        </group>
        <group ref={strapRef}>
          <mesh
            geometry={nodes.strap.geometry}
            material={leather}
            renderOrder={STRAP_ORDER}
          />
          <mesh
            geometry={nodes.stitching.geometry}
            material={threadMaterial}
            renderOrder={STRAP_ORDER}
          />
        </group>
        {LAYER_NAMES.map((name) => (
          <group
            key={name}
            ref={(layer) => {
              if (layer) layerRefs.current.set(name, layer);
              else layerRefs.current.delete(name);
            }}
          >
            {WATCH_LAYERS[name].parts.map((part) => {
              const motion = GEAR_MOTIONS[part];
              if (motion !== undefined) {
                return <Gear key={part} wheel={nodes[part]} motion={motion} />;
              }
              return (
                <mesh
                  key={part}
                  castShadow={!PART_MATERIALS[part]}
                  receiveShadow
                  ref={part === "rotor" ? rotorRef : undefined}
                  position={nodes[part].position}
                  geometry={nodes[part].geometry}
                  material={nodes[part].material}
                >
                  {PART_MATERIALS[part]}
                </mesh>
              );
            })}
            {name === "hands" && (
              <WatchHands
                hour={nodes.hourHand}
                minute={nodes.minuteHand}
                second={nodes.secondHand}
              />
            )}
          </group>
        ))}
      </group>
    </group>
  );
}
