import { BALANCE_SECONDS, LAYER_NAMES, WATCH_LAYERS } from "@/config/scene";
import { getMovementSeconds } from "./clock";
import {
  createMixer,
  playLayers,
  playStrapTurn,
  playTick,
  setMood,
  startHum,
  type Mixer,
} from "./soundParts";
import { stage } from "./stage";

/** The watch ticks each time the balance passes its middle: twice per swing. */
const BEAT_SECONDS = BALANCE_SECONDS / 2;

/** How often the sound looks at the watch, and how far ahead it plans ticks. */
const UPDATE_MS = 100;
const PLAN_AHEAD_SECONDS = 0.3;
/**
 * The clock of the sound card moves in small steps. Smaller differences from
 * the clock of the picture are ignored, or the ticking would stumble.
 */
const SYNC_TOLERANCE_SECONDS = 0.03;
/** Right after the start the browser does not know yet how late the speakers are. */
const FIRST_TICK_SECONDS = 0.3;

const FADE_SECONDS = 0.4;
/** A fade gets this much closer to its end per `FADE_SECONDS`: about 98%. */
const FADE_STEPS = 4;
const MS_PER_SECOND = 1000;

/** The watch counts as closed below this share and as open above the other. */
const CLOSED_BELOW = 0.05;
const OPEN_ABOVE = 0.95;

/** Stops the sound. Undefined while the sound is off. */
let stopPlaying: (() => void) | undefined;
let playingMixer: Mixer | undefined;

const fullDistance = LAYER_NAMES.reduce(
  (sum, name) => sum + Math.abs(WATCH_LAYERS[name].explodedZ),
  0,
);

/** How far the watch is open, from 0 to 1. */
function getOpenness() {
  const distance = LAYER_NAMES.reduce(
    (sum, name) => sum + Math.abs(stage.layers[name]),
    0,
  );
  return distance / fullDistance;
}

/** Where the layers rest, or undefined while they are on their way. */
function getRest(openness: number) {
  if (openness < CLOSED_BELOW) return "closed";
  if (openness > OPEN_ABOVE) return "open";
}

/** Returns a function that plans the ticks of the next moment, on the beat of the balance. */
function createTicking(mixer: Mixer) {
  const { context } = mixer;
  let clockDifference = Infinity;
  let lastTick = 0;

  return () => {
    if (context.currentTime < FIRST_TICK_SECONDS) return;

    const now = getMovementSeconds();
    // What the context plays now is heard a little later, so it starts earlier.
    const difference = context.currentTime - (context.outputLatency || 0) - now;
    if (Math.abs(difference - clockDifference) > SYNC_TOLERANCE_SECONDS) {
      clockDifference = difference;
    }

    let beat = Math.ceil(now / BEAT_SECONDS);
    for (; beat * BEAT_SECONDS < now + PLAN_AHEAD_SECONDS; beat++) {
      const tick = beat * BEAT_SECONDS + clockDifference;
      const isPlanned = tick < lastTick + BEAT_SECONDS / 2;
      if (isPlanned || tick < context.currentTime) continue;
      playTick(mixer, tick, beat % 2 === 1);
      lastTick = tick;
    }
  };
}

/** Returns a function that lets the sound follow the story, both ways. */
function createStorySound(mixer: Mixer) {
  let lastOpenness: number | undefined;
  let lastFullness: number | undefined;
  let lastRest = getRest(getOpenness());

  return () => {
    const openness = getOpenness();
    const { fullness } = stage.sound;
    if (openness === lastOpenness && fullness === lastFullness) return;
    lastOpenness = openness;
    lastFullness = fullness;
    setMood(mixer, openness, fullness);

    const rest = getRest(openness);
    if (rest === lastRest) return;
    if (lastRest) {
      playLayers(mixer, mixer.context.currentTime, lastRest === "closed");
    }
    lastRest = rest;
  };
}

/**
 * Turns the sound on. Call it in a click: browsers keep a page silent until the
 * visitor has done something on it. Like the canvas, the sound only reads the
 * stage, so the scroll animation does not need to know about it.
 */
export function startSound() {
  const context = new AudioContext();
  const mixer = createMixer(context);
  const { gain } = mixer.master;
  gain.setValueAtTime(0, context.currentTime);
  gain.setTargetAtTime(1, context.currentTime, FADE_SECONDS / FADE_STEPS);

  startHum(mixer);
  const planTicks = createTicking(mixer);
  const followStory = createStorySound(mixer);
  const timer = setInterval(() => {
    if (context.state !== "running") return;
    planTicks();
    followStory();
  }, UPDATE_MS);

  // Silent while the visitor looks at another tab.
  const listeners = new AbortController();
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) void context.suspend();
      else void context.resume();
    },
    { signal: listeners.signal },
  );

  playingMixer = mixer;
  stopPlaying = () => {
    clearInterval(timer);
    listeners.abort();
    gain.cancelScheduledValues(context.currentTime);
    gain.setTargetAtTime(0, context.currentTime, FADE_SECONDS / FADE_STEPS);
    setTimeout(() => void context.close(), FADE_SECONDS * MS_PER_SECOND);
  };
}

export function stopSound() {
  stopPlaying?.();
  stopPlaying = undefined;
  playingMixer = undefined;
}

/** Plays along with the turn that shows a new strap, if the sound is on. */
export function playStrapSound() {
  if (playingMixer) {
    playStrapTurn(playingMixer, playingMixer.context.currentTime);
  }
}
