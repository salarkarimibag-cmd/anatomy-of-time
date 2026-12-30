"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { BackSide } from "three";

const ROOM_SIZE = 20;
const ROOM_COLOR = "#363431";

/** Glowing panels that exist only as reflections on the metal and glass. */
export function StudioLights() {
  return (
    <Environment resolution={512}>
      {/* Key: large, warm, above and to the left */}
      <Lightformer
        intensity={9}
        color="#ffe2bd"
        position={[-4, 5, 4]}
        scale={[5, 3]}
        target={[0, 0, 0]}
      />
      {/* Rim: tall, cool strip that outlines the right edge */}
      <Lightformer
        intensity={10}
        color="#cfe0ff"
        position={[6, 1, -1]}
        scale={[1, 7]}
        target={[0, 0, 0]}
      />
      {/* Top: narrow strip that draws a highlight along the bezel and strap */}
      <Lightformer
        intensity={8}
        color="#fff1dc"
        position={[1, 6, 5]}
        scale={[6, 1]}
        target={[0, 0, 0]}
      />
      {/* Fill: weak light from the front so the dial stays readable */}
      <Lightformer
        intensity={0.7}
        position={[1, 0, 8]}
        scale={[8, 5]}
        target={[0, 0, 0]}
      />
      {/* Room: a faint glow all around, so flat metal is never fully black */}
      <mesh scale={ROOM_SIZE}>
        <sphereGeometry />
        <meshBasicMaterial color={ROOM_COLOR} side={BackSide} />
      </mesh>
    </Environment>
  );
}
