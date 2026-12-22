import type { ShotName } from "./scene";

export type StorySection = {
  /** Where the camera rests in this section. */
  shot: Exclude<ShotName, "backOpen">;
  /** Height of the section, in screens. More screens means a slower scene. */
  screens: number;
  title: string;
  text: string;
};

export const STORY: StorySection[] = [
  {
    shot: "hero",
    screens: 1.5,
    title: "Anatomy of Time",
    text: "Scroll to open it.",
  },
  {
    shot: "face",
    screens: 2,
    title: "The face",
    text: "The only part you were meant to see.",
  },
  {
    shot: "exploded",
    screens: 4,
    title: "Layer by layer",
    text: "Every part waits for another.",
  },
  {
    shot: "heart",
    screens: 2.5,
    title: "The heartbeat",
    text: "A spring breathes. A wheel answers. Time moves.",
  },
  {
    shot: "back",
    screens: 4,
    title: "Whole again",
    text: "Now you know what is inside.",
  },
  {
    shot: "final",
    screens: 1.5,
    title: "Make it yours",
    text: "Pick a strap. Drag the watch to turn it.",
  },
];
