import { invalidate } from "@react-three/fiber";
import gsap from "gsap";
import type { StrapColor } from "@/config/scene";
import { stage } from "./stage";
import { fadeStrapColor } from "./strapLeather";

const FULL_TURN = Math.PI * 2;
const SPIN_SECONDS = 2;
/** The new colour arrives while the back of the watch passes by. */
const FADE_DELAY = 0.6;
const FADE_SECONDS = 0.8;

/**
 * Turns the watch once around and changes the strap on the way. A visitor who
 * picks again during the turn gets the new colour in the same turn, so quick
 * clicks never make the watch jump. With reduced motion only the colour fades.
 */
export function changeStrap(color: StrapColor) {
  const { spin } = stage;
  const skipsSpin =
    gsap.isTweening(spin) ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  fadeStrapColor(color, FADE_SECONDS, skipsSpin ? 0 : FADE_DELAY);
  if (skipsSpin) return;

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
