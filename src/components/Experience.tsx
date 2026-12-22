"use client";

import { useRef, type ReactNode } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  createStills,
  createStoryTimeline,
  startSmoothScroll,
} from "@/lib/storyAnimation";
import { Scene } from "./Scene";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/** Keeps the canvas fixed behind the story and ties it to the scroll. */
export function Experience({ children }: { children: ReactNode }) {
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
        <Scene />
      </div>
      <div ref={storyRef} className="relative">
        {children}
      </div>
    </>
  );
}
