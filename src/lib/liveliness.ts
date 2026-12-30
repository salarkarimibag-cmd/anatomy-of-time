import { invalidate } from "@react-three/fiber";
import gsap from "gsap";
import { IDLE_SECONDS } from "@/config/scene";
import { stage } from "./stage";

/** How far the light glides to each side, in radians, and how long that takes. */
const DRIFT_ANGLE = 0.25;
const DRIFT_SECONDS = 5;

/** How far the watch leans when the pointer is at the window's edge, in radians. */
const LEAN_YAW = 0.16;
const LEAN_PITCH = 0.1;
/** The watch follows late and softly, as something with weight would. */
const LEAN_SECONDS = 1.4;

/** The studio light glides slowly from side to side, for ever. */
function driftLight() {
  gsap
    .timeline({
      repeat: -1,
      defaults: { duration: DRIFT_SECONDS },
      onUpdate: () => invalidate(),
    })
    .to(stage.drift, { angle: DRIFT_ANGLE, ease: "sine.out" })
    .to(stage.drift, {
      angle: -DRIFT_ANGLE,
      duration: DRIFT_SECONDS * 2,
      ease: "sine.inOut",
    })
    .to(stage.drift, { angle: 0, ease: "sine.in" });
}

/**
 * The watch leans towards the mouse or finger and straightens up again when
 * neither moves. Returns a function that stops it.
 */
function followPointer() {
  const follow = {
    duration: LEAN_SECONDS,
    ease: "power2.out",
    onUpdate: () => invalidate(),
  };
  const leanYaw = gsap.quickTo(stage.lean, "yaw", follow);
  const leanPitch = gsap.quickTo(stage.lean, "pitch", follow);

  const straighten = gsap.delayedCall(IDLE_SECONDS, () => {
    leanYaw(0);
    leanPitch(0);
  });

  // From -1 at the left or top edge of the window to 1 at the other edge.
  const leanTowards = ({ clientX, clientY }: MouseEvent | Touch) => {
    leanYaw(gsap.utils.mapRange(0, window.innerWidth, -1, 1, clientX) * LEAN_YAW);
    leanPitch(
      gsap.utils.mapRange(0, window.innerHeight, -1, 1, clientY) * LEAN_PITCH,
    );
    straighten.restart(true);
  };

  const listeners = new AbortController();
  const options = { passive: true, signal: listeners.signal };
  const page = document.documentElement;
  page.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType !== "touch") leanTowards(event);
    },
    options,
  );
  // Pointer events of a finger end as soon as the page scrolls; touch events go on.
  page.addEventListener(
    "touchmove",
    (event) => leanTowards(event.touches[0]),
    options,
  );

  return () => listeners.abort();
}

/**
 * Keeps the watch alive while nobody scrolls. Call it inside gsap.matchMedia,
 * which undoes the tweens. Returns a function that removes the listeners.
 */
export function startLiveliness() {
  driftLight();
  return followPointer();
}
