import { invalidate } from "@react-three/fiber";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import {
  LAYER_NAMES,
  SHOTS,
  WATCH_LAYERS,
  type ShotName,
} from "@/config/scene";
import { STORY, type StorySection } from "@/config/story";
import { stage } from "./stage";

const MS_PER_SECOND = 1000;
const INTRO_SECONDS = 2.8;
const STILL_FADE_SECONDS = 0.5;

/** Timeline lengths below are in screens of scrolling, not in seconds. */
const CAMERA_MOVE = 1;
const LAYER_MOVE = 1.4;
const LAYER_STAGGER = 0.8;
const ROTOR_MOVE = 2.4;

/** A full turn: the rotor must rest where it hides the marks under it. */
const ROTOR_TURN = Math.PI * 2;

const furthestLayer = Math.max(
  ...LAYER_NAMES.map((name) => Math.abs(WATCH_LAYERS[name].explodedZ)),
);

function render() {
  invalidate();
}

/** Smooths the mouse wheel. Returns a function that turns it off. */
export function startSmoothScroll() {
  const lenis = new Lenis({ autoRaf: false });
  const updateLenis = (seconds: number) => lenis.raf(seconds * MS_PER_SECOND);

  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add(updateLenis);
  gsap.ticker.lagSmoothing(0);

  return () => {
    gsap.ticker.remove(updateLenis);
    lenis.destroy();
  };
}

type Timeline = gsap.core.Timeline;

/** What happens around the start of each section. */
const SCENES: Record<
  StorySection["shot"],
  (timeline: Timeline, start: number) => void
> = {
  hero: () => {},
  face: (timeline, start) => moveTo(timeline, "face", start),
  exploded: (timeline, start) => {
    moveTo(timeline, "exploded", start);
    openWatch(timeline, start);
  },
  heart: (timeline, start) => cutTo(timeline, "heart", start),
  back: (timeline, start) => {
    cutTo(timeline, "backOpen", start);
    closeWatch(timeline, start);
    moveTo(timeline, "back", start + LAYER_MOVE + LAYER_STAGGER);
    timeline.to(
      stage.rotor,
      { angle: ROTOR_TURN, duration: ROTOR_MOVE },
      start,
    );
  },
  final: (timeline, start) => moveTo(timeline, "final", start),
};

/** One timeline for the whole story. Its playhead follows the scrollbar. */
export function createStoryTimeline(story: HTMLElement) {
  const timeline = gsap.timeline({
    defaults: { ease: "power1.inOut" },
    onUpdate: render,
    scrollTrigger: {
      trigger: story,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
    },
  });

  let sectionStart = 0;
  for (const { shot, screens } of STORY) {
    SCENES[shot](timeline, sectionStart);
    sectionStart += screens;
  }

  // The last screen is already visible when scrolling ends, hence the -1.
  // The empty tween stretches the timeline to exactly that length.
  timeline.set({}, {}, sectionStart - 1);
}

/** Glides the camera to a shot, arriving at `end`. */
function moveTo(timeline: Timeline, shot: ShotName, end: number) {
  timeline.to(
    stage.view,
    { ...SHOTS[shot], duration: CAMERA_MOVE },
    end - CAMERA_MOVE,
  );
}

/** Dims the lights, changes the scene in the dark and lights it again. */
function cutTo(timeline: Timeline, shot: ShotName, end: number) {
  const dark = end - CAMERA_MOVE / 2;
  const fade = { duration: CAMERA_MOVE / 2, ease: "none" };
  const { brightness, ...view } = SHOTS[shot];

  timeline.to(stage.view, { brightness: 0, ...fade }, end - CAMERA_MOVE);
  timeline.set(stage.view, view, dark);
  timeline.to(stage.view, { brightness, ...fade }, dark);
}

/** The outer layers leave first, so nothing passes through anything else. */
function openWatch(timeline: Timeline, start: number) {
  for (const name of LAYER_NAMES) {
    const { explodedZ } = WATCH_LAYERS[name];
    const delay = (1 - Math.abs(explodedZ) / furthestLayer) * LAYER_STAGGER;
    timeline.to(
      stage.layers,
      { [name]: explodedZ, duration: LAYER_MOVE },
      start + delay,
    );
  }
}

/** The inner layers return first. */
function closeWatch(timeline: Timeline, start: number) {
  for (const name of LAYER_NAMES) {
    const { explodedZ } = WATCH_LAYERS[name];
    const delay = (Math.abs(explodedZ) / furthestLayer) * LAYER_STAGGER;
    timeline.to(
      stage.layers,
      { [name]: 0, duration: LAYER_MOVE },
      start + delay,
    );
  }
}

/** For reduced motion: one still picture per section, changed with a fade. */
export function createStills(story: HTMLElement, canvas: HTMLElement) {
  STORY.forEach(({ shot }, index) => {
    ScrollTrigger.create({
      trigger: story.children[index],
      start: "top center",
      end: "bottom center",
      onToggle: ({ isActive }) => {
        if (!isActive) return;
        Object.assign(stage.view, SHOTS[shot]);
        for (const name of LAYER_NAMES) {
          stage.layers[name] =
            shot === "exploded" ? WATCH_LAYERS[name].explodedZ : 0;
        }
        render();
        gsap.fromTo(
          canvas,
          { opacity: 0 },
          { opacity: 1, duration: STILL_FADE_SECONDS, overwrite: true },
        );
      },
    });
  });
}

/** Light glides over the watch. Returns a function that stops it. */
export function playIntro() {
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const tween = gsap.to(stage.intro, {
    brightness: 1,
    lightOffset: 0,
    duration: reduceMotion ? 0 : INTRO_SECONDS,
    ease: "power2.out",
    onUpdate: render,
  });
  return () => {
    tween.kill();
  };
}
