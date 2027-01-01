import { STORY } from "@/config/story";

/**
 * Keeps the visitor at the same point of the story when the screen changes, as
 * it does when a phone is turned. The browser only keeps the distance from the
 * top in pixels, and on a screen of another height that is another scene.
 * Returns a function that stops it.
 */
export function keepPlace(story: HTMLElement) {
  let height = story.offsetHeight;
  /** Share of the story that has been scrolled by. */
  let place = window.scrollY / height;

  const listeners = new AbortController();
  window.addEventListener(
    "scroll",
    () => {
      // Turning a phone can also scroll it, before the new height is known here.
      if (story.offsetHeight === height) place = window.scrollY / height;
    },
    { passive: true, signal: listeners.signal },
  );

  const observer = new ResizeObserver(() => {
    if (story.offsetHeight === height) return;
    height = story.offsetHeight;
    window.scrollTo(0, place * height);
  });
  observer.observe(story);

  return () => {
    listeners.abort();
    observer.disconnect();
  };
}

/** The `#name` that leads to the scene on screen. Empty for the first one. */
export function getSceneHash() {
  const others = STORY.slice(1);
  const current = others.findLast(({ shot }) => {
    const section = document.getElementById(shot)?.closest("section");
    if (!section) return false;
    return section.getBoundingClientRect().top <= window.innerHeight / 2;
  });
  return current ? `#${current.shot}` : "";
}
