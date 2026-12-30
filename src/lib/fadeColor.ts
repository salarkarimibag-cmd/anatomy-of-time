import { invalidate } from "@react-three/fiber";
import gsap from "gsap";
import { Color } from "three";

export type Fade = { duration: number; delay: number };

/** Blends a colour of the 3D scene into another one and redraws on the way. */
export function fadeColor(
  color: Color,
  target: string,
  fade: Fade,
  onUpdate?: () => void,
) {
  const { r, g, b } = new Color(target);
  gsap.to(color, {
    r,
    g,
    b,
    ...fade,
    overwrite: true,
    onUpdate: () => {
      onUpdate?.();
      invalidate();
    },
  });
}
