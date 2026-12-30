"use client";

import { useRef, type ReactNode } from "react";
import { preload } from "react-dom";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { LOCALES, type Locale } from "@/config/locales";
import { LEATHER_GRAIN_URL, WATCH_MODEL_URL } from "@/config/scene";
import type { Dictionary } from "@/dictionaries/types";
import {
  createStills,
  createStoryTimeline,
  startSmoothScroll,
} from "@/lib/storyAnimation";
import { LoadingDial } from "./LoadingDial";
import { Scene } from "./Scene";
import { SceneBoundary } from "./SceneBoundary";

gsap.registerPlugin(useGSAP, ScrollTrigger);

type ExperienceProps = {
  locale: Locale;
  loadingWords: Dictionary["loading"];
  children: ReactNode;
};

/** Keeps the canvas fixed behind the story and ties it to the scroll. */
export function Experience({
  locale,
  loadingWords,
  children,
}: ExperienceProps) {
  // Puts both files in the page's head, so they start before the JavaScript.
  preload(WATCH_MODEL_URL, { as: "fetch", crossOrigin: "anonymous" });
  preload(LEATHER_GRAIN_URL, { as: "image", crossOrigin: "anonymous" });

  const canvasRef = useRef<HTMLDivElement>(null);
  const storyRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const canvas = canvasRef.current;
    const story = storyRef.current;
    if (!canvas || !story) return;

    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      createStoryTimeline(story);
      return startSmoothScroll();
    });
    media.add("(prefers-reduced-motion: reduce)", () => {
      createStills(story, canvas);
    });
  });

  return (
    <>
      <div ref={canvasRef} className="fixed inset-0" aria-hidden="true">
        <SceneBoundary>
          <Scene direction={LOCALES[locale].direction} />
        </SceneBoundary>
      </div>
      <div ref={storyRef} className="relative">
        {children}
      </div>
      <LoadingDial locale={locale} words={loadingWords} />
    </>
  );
}
