import { invalidate } from "@react-three/fiber";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";
import {
  LAYER_NAMES,
  SHOTS,
  WATCH_LAYERS,
  type Orientation,
  type Shot,
  type ShotName,
} from "@/config/scene";
import { STORY, type StorySection } from "@/config/story";
import { stage } from "./stage";

const MS_PER_SECOND = 1000;
const INTRO_SECONDS = 2.8;
const STILL_FADE_SECONDS = 0.5;
/** Slow enough to watch what happens on the way to a linked scene. */
const JUMP_SECONDS = 2;

/** Timeline lengths below are in screens of scrolling, not in seconds. */
const CAMERA_MOVE = 1;
const LAYER_MOVE = 1.4;
const LAYER_STAGGER = 0.8;
const ROTOR_MOVE = 2.4;

/** A full turn: the rotor must rest where it hides the marks under it. */
const ROTOR_TURN = Math.PI * 2;
/** On upright screens a text is gone after rising this share of the screen. */
const TEXT_FADE_RISE = 0.06;
/** A text appears once the top of its section has risen to this height. */
const REVEAL_START = "top 40%";
const REVEAL_SECONDS = 1.1;
const REVEAL_STAGGER = 0.14;
/** How far each line rises, as a share of its own height. */
const REVEAL_RISE = 45;
/** The marks on the wall turn slowly through the whole story. */
const BACKDROP_TURN = Math.PI * 0.75;

const furthestLayer = Math.max(
  ...LAYER_NAMES.map((name) => Math.abs(WATCH_LAYERS[name].explodedZ)),
);

function render() {
  invalidate();
}

/** Smooths the mouse wheel and links within the page. Returns a function that turns it off. */
export function startSmoothScroll() {
  const lenis = new Lenis({
    autoRaf: false,
    anchors: { duration: JUMP_SECONDS },
  });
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
type Shots = Record<ShotName, Shot>;

/** What happens around the start of each section. */
const SCENES: Record<
  StorySection["shot"],
  (timeline: Timeline, start: number, shots: Shots) => void
> = {
  hero: () => {},
  face: (timeline, start, shots) => {
    moveTo(timeline, shots.face, start);
    timeline.to(
      stage.sound,
      { fullness: 1, duration: CAMERA_MOVE },
      start - CAMERA_MOVE,
    );
  },
  exploded: (timeline, start, shots) => {
    moveTo(timeline, shots.exploded, start);
    openWatch(timeline, start);
  },
  back: (timeline, start, shots) => {
    moveTo(timeline, shots.backOpen, start);
    closeWatch(timeline, start);
    moveTo(timeline, shots.back, start + LAYER_MOVE + LAYER_STAGGER);
    timeline.to(
      stage.rotor,
      { angle: ROTOR_TURN, duration: ROTOR_MOVE },
      start,
    );
  },
  final: (timeline, start, shots) => moveTo(timeline, shots.final, start),
};

/** One timeline for the whole story. Its playhead follows the scrollbar. */
export function createStoryTimeline(
  story: HTMLElement,
  orientation: Orientation,
) {
  const shots = SHOTS[orientation];
  Object.assign(stage.view, shots.hero);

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
    SCENES[shot](timeline, sectionStart, shots);
    sectionStart += screens;
  }

  // The last screen is already visible when scrolling ends, hence the -1.
  // This tween also stretches the timeline to exactly that length.
  timeline.to(
    stage.backdrop,
    { angle: BACKDROP_TURN, duration: sectionStart - 1, ease: "none" },
    0,
  );
}

/** Glides the camera to a shot, arriving at `end`. */
function moveTo(timeline: Timeline, shot: Shot, end: number) {
  timeline.to(
    stage.view,
    { ...shot, duration: CAMERA_MOVE },
    end - CAMERA_MOVE,
  );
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
export function createStills(
  story: HTMLElement,
  canvas: HTMLElement,
  orientation: Orientation,
) {
  const shots = SHOTS[orientation];
  Object.assign(stage.view, shots.hero);

  STORY.forEach(({ shot }, index) => {
    ScrollTrigger.create({
      trigger: story.children[index],
      start: "top center",
      end: "bottom center",
      onToggle: ({ isActive }) => {
        if (!isActive) return;
        Object.assign(stage.view, shots[shot]);
        stage.sound.fullness = shot === "hero" ? 0 : 1;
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

/**
 * For upright screens, where the watch stands above the text: each text fades
 * as it starts to rise, so it never crosses the watch. The last one stays,
 * because the watch leaves together with it.
 */
export function fadeLeavingTexts(story: HTMLElement) {
  for (const section of [...story.children].slice(0, -1)) {
    const text = section.querySelector<HTMLElement>("[data-story-text]");
    const panel = section.firstElementChild;
    if (!text || !panel) continue;

    // The sticky panel starts to rise when the end of its section reaches it.
    gsap.to(text, {
      opacity: 0,
      ease: "none",
      scrollTrigger: {
        trigger: section,
        start: () => `bottom ${panel.clientHeight}px`,
        end: () => `bottom ${panel.clientHeight * (1 - TEXT_FADE_RISE)}px`,
        scrub: true,
        invalidateOnRefresh: true,
      },
    });
  }
}

/**
 * Brings in each text line by line when the visitor reaches it, and takes it
 * away again on the way back. The first text is left alone: it is already on
 * screen before the JavaScript runs, so hiding it would make it blink.
 */
export function revealTexts(story: HTMLElement) {
  for (const section of [...story.children].slice(1)) {
    const text = section.querySelector("[data-story-text]");
    if (!text) continue;

    // Only lines are split: Persian letters must stay joined. The lines are
    // measured again when the font arrives or the width changes.
    SplitText.create(text.querySelectorAll("h2, p"), {
      type: "lines",
      autoSplit: true,
      aria: "none",
      onSplit: ({ lines }) =>
        gsap.from([...lines, ...text.querySelectorAll("fieldset")], {
          opacity: 0,
          yPercent: REVEAL_RISE,
          duration: REVEAL_SECONDS,
          stagger: REVEAL_STAGGER,
          ease: "power3.out",
          scrollTrigger: {
            trigger: section,
            start: REVEAL_START,
            toggleActions: "play none none reverse",
          },
        }),
    });
  }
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
