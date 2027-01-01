import type { Dictionary } from "./types";

export const en: Dictionary = {
  metadata: {
    title: "Anatomy of Time",
    description:
      "An unofficial concept project: a mechanical watch that opens layer by layer.",
    imageAlt:
      "A watch with a burgundy leather strap and an open dial that shows its gears.",
  },
  story: {
    hero: { title: "Anatomy of Time", text: "Scroll to open it." },
    face: { title: "The face", text: "The only part you were meant to see." },
    exploded: {
      title: "Layer by layer",
      text: "Every part waits for another.",
    },
    back: { title: "Whole again", text: "Now you know what is inside." },
    final: {
      title: "Make it yours",
      text: "Pick a strap. Drag the watch to turn it.",
    },
  },
  progress: "Scenes",
  strap: {
    label: "Strap colour",
    colors: {
      burgundy: "Burgundy",
      black: "Black",
      navy: "Navy",
      forest: "Forest",
      cognac: "Cognac",
    },
  },
  turn: { label: "Turn the watch", unit: "degrees" },
  languages: "Language",
  sound: "Sound",
  notFound: {
    title: "Lost in time",
    text: "There is no page at this address.",
    home: "Back to the watch",
  },
  loading: {
    label: "Loading the watch",
    failed: "The watch could not be loaded.",
    retry: "Try again",
  },
  footer: {
    disclaimer:
      "An unofficial concept project. It is not affiliated with or endorsed by Fossil or Miyota.",
    model: "3D model:",
    author: "by",
    license: "Licence:",
    modified: "Modified for this site.",
    portfolio: "See my portfolio",
  },
};
