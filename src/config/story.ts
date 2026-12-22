import type { ShotName } from "./scene";

/** Each section is named after the shot where the camera rests in it. */
export type SectionName = Exclude<ShotName, "backOpen">;

export type StorySection = {
  shot: SectionName;
  /** Height of the section, in screens. More screens means a slower scene. */
  screens: number;
};

/** The words of each section are in src/dictionaries. */
export const STORY: StorySection[] = [
  { shot: "hero", screens: 1.5 },
  { shot: "face", screens: 2 },
  { shot: "exploded", screens: 4 },
  { shot: "back", screens: 4 },
  { shot: "final", screens: 1.5 },
];
