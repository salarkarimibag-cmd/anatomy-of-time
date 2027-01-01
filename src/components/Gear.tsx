"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import type { Mesh } from "three";
import {
  BALANCE_SECONDS,
  BALANCE_SWING,
  GEAR_SPEED,
  type GearMotion,
} from "@/config/scene";
import { getMovementSeconds } from "@/lib/clock";

const FULL_TURN = Math.PI * 2;

function getAngle(motion: GearMotion, seconds: number) {
  if (motion === "swing") {
    return BALANCE_SWING * Math.sin((seconds / BALANCE_SECONDS) * FULL_TURN);
  }
  return (motion * GEAR_SPEED * seconds) % FULL_TURN;
}

/** One wheel of the movement, turning on its own axis. Still for reduced motion. */
export function Gear({ wheel, motion }: { wheel: Mesh; motion: GearMotion }) {
  const gearRef = useRef<Mesh>(null);
  const isMovingRef = useRef(false);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    function updateMotion() {
      isMovingRef.current = !reduceMotion.matches;
      invalidate();
    }

    updateMotion();
    reduceMotion.addEventListener("change", updateMotion);
    return () => reduceMotion.removeEventListener("change", updateMotion);
  }, [invalidate]);

  useFrame(() => {
    if (!isMovingRef.current) return;
    gearRef.current?.rotation.set(0, 0, getAngle(motion, getMovementSeconds()));
    // The canvas draws only on request, so each frame asks for the next one.
    invalidate();
  });

  return (
    <mesh
      castShadow
      receiveShadow
      ref={gearRef}
      position={wheel.position}
      geometry={wheel.geometry}
      material={wheel.material}
    />
  );
}
