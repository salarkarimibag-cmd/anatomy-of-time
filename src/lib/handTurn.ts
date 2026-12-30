import { invalidate } from "@react-three/fiber";
import gsap from "gsap";
import { MathUtils } from "three";
import { IDLE_SECONDS } from "@/config/scene";
import { stage } from "./stage";

const FULL_TURN = Math.PI * 2;
const MAX_PITCH = 0.6;
const RETURN_SECONDS = 1.8;

/** Stops the way back, because the visitor has taken hold of the watch. */
export function holdWatch() {
  gsap.killTweensOf(stage.drag);
}

/** Turns the watch by hand. Angles are in radians. */
export function turnWatch(yaw: number, pitch: number) {
  const { drag } = stage;
  // Kept within half a turn to each side: it looks the same, and the way back
  // is always the shortest one, however often the watch was turned around.
  drag.yaw =
    MathUtils.euclideanModulo(drag.yaw + yaw + Math.PI, FULL_TURN) - Math.PI;
  drag.pitch = MathUtils.clamp(drag.pitch + pitch, -MAX_PITCH, MAX_PITCH);
  invalidate();
}

/**
 * Lets go of the watch. Left alone for a moment, it turns back to where it
 * started; with reduced motion it is simply there again.
 */
export function releaseWatch(onReturned: () => void) {
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  gsap.to(stage.drag, {
    yaw: 0,
    pitch: 0,
    delay: IDLE_SECONDS,
    duration: reduceMotion ? 0 : RETURN_SECONDS,
    ease: "power2.inOut",
    overwrite: true,
    onUpdate: () => invalidate(),
    onComplete: onReturned,
  });
}
