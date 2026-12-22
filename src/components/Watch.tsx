"use client";

import { useRef } from "react";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import {
  Texture,
  type BufferGeometry,
  type Group,
  type Mesh,
  type MeshStandardMaterial,
} from "three";
import {
  LAYER_NAMES,
  WATCH_LAYERS,
  WATCH_MODEL_URL,
  WATCH_SCALE,
  type LayerName,
} from "@/config/scene";
import { stage } from "@/lib/stage";
import { tintLeather } from "@/lib/strapLeather";
import { PART_MATERIALS } from "./partMaterials";
import { WatchHands } from "./WatchHands";

const USE_DRACO = false;

/** Keeps textures sharp on surfaces seen at an angle. three.js defaults to 1. */
Texture.DEFAULT_ANISOTROPY = 8;

type LayerPart = (typeof WATCH_LAYERS)[LayerName]["parts"][number];
type HandName = "hourHand" | "minuteHand" | "secondHand";
type StandardMesh = Mesh<BufferGeometry, MeshStandardMaterial>;
type WatchNodes = Record<LayerPart | HandName | "strap", StandardMesh>;

export function Watch() {
  const gltf = useGLTF(WATCH_MODEL_URL, USE_DRACO);
  const nodes = gltf.nodes as unknown as WatchNodes;
  const watchRef = useRef<Group>(null);
  const rotorRef = useRef<Mesh>(null);
  const layerRefs = useRef(new Map<LayerName, Group>());
  const strapRef = useRef<StandardMesh>(null);

  useFrame(() => {
    const { view, drag, rotor } = stage;

    if (watchRef.current) {
      watchRef.current.rotation.set(
        drag.pitch * view.dragAmount,
        view.turn + drag.yaw * view.dragAmount,
        0,
      );
    }
    rotorRef.current?.rotation.set(0, 0, rotor.angle);

    layerRefs.current.forEach((layer, name) => {
      layer.position.z = stage.layers[name];
    });

    if (strapRef.current) {
      strapRef.current.visible = view.strapOpacity > 0;
      strapRef.current.material.opacity = view.strapOpacity;
    }
  });

  return (
    <group ref={watchRef} scale={WATCH_SCALE}>
      <mesh
        ref={strapRef}
        geometry={nodes.strap.geometry}
        material={nodes.strap.material}
        material-transparent
        material-onBeforeCompile={tintLeather}
      />
      {LAYER_NAMES.map((name) => (
        <group
          key={name}
          ref={(layer) => {
            if (layer) layerRefs.current.set(name, layer);
            else layerRefs.current.delete(name);
          }}
        >
          {WATCH_LAYERS[name].parts.map((part) => (
            <mesh
              key={part}
              ref={part === "rotor" ? rotorRef : undefined}
              position={nodes[part].position}
              geometry={nodes[part].geometry}
              material={nodes[part].material}
            >
              {PART_MATERIALS[part]}
            </mesh>
          ))}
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
  );
}
