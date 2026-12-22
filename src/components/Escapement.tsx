"use client";

import { useEffect, useRef } from "react";
import { useAnimations, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import {
  ESCAPEMENT_CENTER,
  ESCAPEMENT_MODEL_URL,
  ESCAPEMENT_SCALE,
} from "@/config/scene";
import { stage } from "@/lib/stage";

const USE_DRACO = false;

/** The beating heart of the watch. It moves on its own, not with the scroll. */
export function Escapement() {
  const { nodes, animations } = useGLTF(ESCAPEMENT_MODEL_URL, USE_DRACO);
  const { actions, names } = useAnimations(animations, nodes.Root);
  const groupRef = useRef<Group>(null);

  useEffect(() => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const beat = actions[names[0]];
    if (!reduceMotion) beat?.play();
    return () => {
      beat?.stop();
    };
  }, [actions, names]);

  useFrame(({ invalidate }) => {
    if (!groupRef.current) return;
    const isVisible = stage.view.heart === 1;
    groupRef.current.visible = isVisible;
    // Keeps frames coming only while the beat can be seen.
    if (isVisible) invalidate();
  });

  return (
    <group ref={groupRef} scale={ESCAPEMENT_SCALE} visible={false}>
      <primitive
        object={nodes.Root}
        position={[-ESCAPEMENT_CENTER.x, -ESCAPEMENT_CENTER.y, 0]}
      />
    </group>
  );
}
