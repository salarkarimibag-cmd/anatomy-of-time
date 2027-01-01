"use client";

import { useRef, type ReactNode } from "react";
import { preload } from "react-dom";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { LOCALES, type Locale } from "@/config/locales";
import {
  BUCKLE_ENGRAVING_URL,
  LEATHER_GRAIN_URL,
  WATCH_MODEL_URL,
} from "@/config/scene";
import type { Dictionary } from "@/dictionaries/types";
import { startLiveliness } from "@/lib/liveliness";
import { keepPlace } from "@/lib/storyPlace";
import {
  createStills,
  createStoryTimeline,
  fadeLeavingTexts,
  revealTexts,
  startSmoothScroll,
} from "@/lib/storyAnimation";
import { LoadingDial } from "./LoadingDial";
import { Scene } from "./Scene";
import { SceneBoundary } from "./SceneBoundary";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

type ExperienceProps = {
  locale: Locale;
  loadingWords: Dictionary["loading"];
  children: ReactNode;
};

/**
 * Keeps the canvas behind the story and ties it to the scroll. On an upright
 * screen the canvas is sticky instead of fixed, so at the end it leaves
 * together with the text and the two never cross.
 */
export function Experience({
  locale,
  loadingWords,
  children,
}: ExperienceProps) {
  // Puts these files in the page's head, so they start before the JavaScript.
  preload(WATCH_MODEL_URL, { as: "fetch", crossOrigin: "anonymous" });
  preload(LEATHER_GRAIN_URL, { as: "image", crossOrigin: "anonymous" });
  preload(BUCKLE_ENGRAVING_URL, { as: "image", crossOrigin: "anonymous" });

  const canvasRef = useRef<HTMLDivElement>(null);
  const storyRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const canvas = canvasRef.current;
    const story = storyRef.current;
    if (!canvas || !story) return;

    const media = gsap.matchMedia();
    media.add("(orientation: portrait)", () => fadeLeavingTexts(story));
    media.add("(prefers-reduced-motion: no-preference)", () =>
      revealTexts(story),
    );
    // Runs again when the visitor turns the phone.
    for (const orientation of ["landscape", "portrait"] as const) {
      const screen = `(orientation: ${orientation})`;
      media.add(`${screen} and (prefers-reduced-motion: no-preference)`, () => {
        createStoryTimeline(story, orientation);
        const stopSmoothScroll = startSmoothScroll();
        const stopLiveliness = startLiveliness();
        return () => {
          stopSmoothScroll();
          stopLiveliness();
        };
      });
      media.add(`${screen} and (prefers-reduced-motion: reduce)`, () => {
        createStills(story, canvas, orientation);
      });
    }

    return keepPlace(story);
  });

  return (
    <>
      <div
        ref={canvasRef}
        className="fixed inset-x-0 top-0 h-svh portrait:sticky"
        aria-hidden="true"
      >
        <SceneBoundary>
          <Scene direction={LOCALES[locale].direction} />
        </SceneBoundary>
      </div>
      <div ref={storyRef} className="relative portrait:-mt-[100svh]">
        {children}
      </div>
      <LoadingDial locale={locale} words={loadingWords} />
    </>
  );
}
