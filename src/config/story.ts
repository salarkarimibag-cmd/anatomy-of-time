import type { ShotName } from "./scene";

/** Each section is named after the shot where the camera rests in it. */
export type SectionName = Exclude<ShotName, "backOpen">;

export type StorySection = {
  shot: SectionName;
  /** Height of the section, in screens. More screens means a slower scene. */
  screens: number;
  /**
   * Where links to the section lead: this many screens after its start, when
   * its picture is complete. Opening and closing the watch takes a while.
   */
  restsAt: number;
};

/** The words of each section are in src/dictionaries. */
export const STORY: StorySection[] = [
  { shot: "hero", screens: 1.5, restsAt: 0 },
  { shot: "face", screens: 2, restsAt: 0 },
  { shot: "exploded", screens: 4, restsAt: 2.2 },
  { shot: "back", screens: 4, restsAt: 2.4 },
  { shot: "final", screens: 1.5, restsAt: 0 },
];
