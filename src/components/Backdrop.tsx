"use client";

import { useFrame } from "@react-three/fiber";
import { PerspectiveCamera } from "three";
import { backdropMaterial } from "@/lib/backdropMaterial";
import { stage } from "@/lib/stage";

/** Before everything else, so the watch is drawn over it. */
const BACKDROP_ORDER = -1;

/** The wall behind the watch: a warm glow and the faint minute track of a dial. */
export function Backdrop() {
  useFrame(({ camera, size }) => {
    if (!(camera instanceof PerspectiveCamera) || !camera.view) return;
    const { uniforms } = backdropMaterial;

    // StageDirector slides the picture; the light has to stay behind the watch.
    uniforms.size.value.set(size.width, size.height);
    uniforms.center.value.set(
      size.width / 2 - camera.view.offsetX,
      size.height / 2 + camera.view.offsetY,
    );
    uniforms.unit.value = size.height * camera.zoom;
    uniforms.angle.value = stage.backdrop.angle;
    uniforms.brightness.value = stage.intro.brightness * stage.view.brightness;
  });

  return (
    <mesh
      material={backdropMaterial}
      renderOrder={BACKDROP_ORDER}
      frustumCulled={false}
    >
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}
