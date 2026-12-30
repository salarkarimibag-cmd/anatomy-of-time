"use client";

import { useEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import type { Mesh } from "three";
import { SECOND_HAND_STEPS } from "@/config/scene";
import { getHandAngles } from "@/lib/clock";

const MS_PER_SECOND = 1000;

type WatchHandsProps = Record<"hour" | "minute" | "second", Mesh>;

/** The three hands, showing the visitor's local time. */
export function WatchHands({ hour, minute, second }: WatchHandsProps) {
  const hourRef = useRef<Mesh>(null);
  const minuteRef = useRef<Mesh>(null);
  const secondRef = useRef<Mesh>(null);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    function showCurrentTime() {
      const angles = getHandAngles(new Date());
      hourRef.current?.rotation.set(0, 0, angles.hour);
      minuteRef.current?.rotation.set(0, 0, angles.minute);
      secondRef.current?.rotation.set(0, 0, angles.second);
      invalidate();
    }

    showCurrentTime();
    const timer = setInterval(
      showCurrentTime,
      MS_PER_SECOND / SECOND_HAND_STEPS,
    );
    return () => clearInterval(timer);
  }, [invalidate]);

  return (
    <>
      <mesh
        castShadow
        receiveShadow
        ref={hourRef}
        geometry={hour.geometry}
        material={hour.material}
        position={hour.position}
      />
      <mesh
        castShadow
        receiveShadow
        ref={minuteRef}
        geometry={minute.geometry}
        material={minute.material}
        position={minute.position}
      />
      <mesh
        castShadow
        receiveShadow
        ref={secondRef}
        geometry={second.geometry}
        material={second.material}
        position={second.position}
      />
    </>
  );
}
