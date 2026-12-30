"use client";

import { useEffect, useState } from "react";
import { STORY, type SectionName } from "@/config/story";
import type { Dictionary } from "@/dictionaries/types";

/** A section is the current one while it crosses the middle of the screen. */
const MIDDLE_LINE = "-50% 0px";

type StoryProgressProps = {
  label: string;
  words: Dictionary["story"];
};

/**
 * One tick per scene, like the marks of a dial: the current one is longer.
 * Each is a link to its scene. Small and upright screens have no room for it.
 */
export function StoryProgress({ label, words }: StoryProgressProps) {
  const [current, setCurrent] = useState<SectionName>(STORY[0].shot);

  useEffect(() => {
    const names = new Map<Element, SectionName>();
    const observer = new IntersectionObserver(
      (entries) => {
        const entered = entries.find((entry) => entry.isIntersecting);
        const name = entered && names.get(entered.target);
        if (name) setCurrent(name);
      },
      { rootMargin: MIDDLE_LINE },
    );
    for (const { shot } of STORY) {
      const section = document.getElementById(shot)?.closest("section");
      if (!section) continue;
      names.set(section, shot);
      observer.observe(section);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <nav
      aria-label={label}
      className="fixed start-0 top-1/2 z-10 hidden -translate-y-1/2 landscape:lg:block"
    >
      <ol>
        {STORY.map(({ shot }) => (
          <li key={shot}>
            <a
              href={`#${shot}`}
              title={words[shot].title}
              aria-current={shot === current ? "true" : undefined}
              className="group flex h-8 w-16 items-center ps-6"
            >
              <span className="sr-only">{words[shot].title}</span>
              <span className="h-px w-3 bg-foreground/50 transition-[width,background-color] duration-300 group-hover:w-5 group-hover:bg-foreground group-aria-[current]:w-7 group-aria-[current]:bg-foreground motion-reduce:transition-none" />
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
