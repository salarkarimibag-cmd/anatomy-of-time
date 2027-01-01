"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { BackSide, MathUtils } from "three";
import { useContextRestores } from "@/lib/contextRestores";

const ROOM_SIZE = 20;
const ROOM_COLOR = "#363431";

/**
 * A curtain of soft light around the watch, as photographers use, seen in the
 * sloping bezel. Its two gaps draw the dark bands that make steel look like steel.
 */
const CURTAIN_COLOR = "#dedbd5";
const CURTAIN_RADIUS = 9;
const CURTAIN_DEPTH = 9;
const CURTAIN_CENTER_Z = 1.5;
/** Where the two halves begin and how far each reaches, in degrees. */
const CURTAIN_STARTS = [10, 190];
const CURTAIN_LENGTH = 138;

/** Glowing panels that exist only as reflections on the metal and glass. */
export function StudioLights() {
  const contextRestores = useContextRestores();

  // Environment draws its reflections once. A new key makes it draw them again.
  return (
    <Environment key={contextRestores} resolution={512}>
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
      {/* Curtain: bright steel on the bezel, the lugs and the crown */}
      {CURTAIN_STARTS.map((start) => (
        <mesh
          key={start}
          position-z={CURTAIN_CENTER_Z}
          rotation-x={Math.PI / 2}
        >
          <cylinderGeometry
            args={[
              CURTAIN_RADIUS,
              CURTAIN_RADIUS,
              CURTAIN_DEPTH,
              32,
              1,
              true,
              MathUtils.degToRad(start),
              MathUtils.degToRad(CURTAIN_LENGTH),
            ]}
          />
          <meshBasicMaterial color={CURTAIN_COLOR} side={BackSide} />
        </mesh>
      ))}
      {/* Room: a faint glow all around, so flat metal is never fully black */}
      <mesh scale={ROOM_SIZE}>
        <sphereGeometry />
        <meshBasicMaterial color={ROOM_COLOR} side={BackSide} />
      </mesh>
    </Environment>
  );
}
