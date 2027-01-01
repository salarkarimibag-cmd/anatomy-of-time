import { invalidate } from "@react-three/fiber";
import gsap from "gsap";
import type { StrapColor } from "@/config/scene";
import { fadeWallColor } from "./backdropMaterial";
import { stage } from "./stage";
import { fadeStrapColor } from "./strapLeather";
import { playStrapSound } from "./watchSound";

const FULL_TURN = Math.PI * 2;
const SPIN_SECONDS = 2;
/** The new colour arrives while the back of the watch passes by. */
const FADE_DELAY = 0.6;
const FADE_SECONDS = 0.8;

/**
 * Turns the watch once around and changes the strap and the wall behind it
 * on the way. A visitor who picks again during the turn gets the new colours in
 * the same turn, so quick clicks never make the watch jump. With
 * reduced motion only the colours fade.
 */
export function changeStrap(color: StrapColor) {
  const { spin } = stage;
  const skipsSpin =
    gsap.isTweening(spin) ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const fade = { duration: FADE_SECONDS, delay: skipsSpin ? 0 : FADE_DELAY };
  fadeStrapColor(color, fade);
  fadeWallColor(color, fade);
  if (skipsSpin) return;

  playStrapSound();
  gsap.fromTo(
    spin,
    { angle: 0 },
    {
      angle: FULL_TURN,
      duration: SPIN_SECONDS,
      ease: "power2.inOut",
      onUpdate: () => invalidate(),
    },
  );
}
