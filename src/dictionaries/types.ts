import type { StrapColorName } from "@/config/scene";
import type { SectionName } from "@/config/story";

/** Every word on the site. TypeScript reports a language that misses one. */
export type Dictionary = {
  metadata: { title: string; description: string; imageAlt: string };
  story: Record<SectionName, { title: string; text: string }>;
  progress: string;
  strap: { label: string; colors: Record<StrapColorName, string> };
  turn: { label: string; unit: string };
  languages: string;
  sound: string;
  notFound: { title: string; text: string; home: string };
  loading: { label: string; failed: string; retry: string };
  footer: {
    disclaimer: string;
    model: string;
    author: string;
    license: string;
    modified: string;
    portfolio: string;
  };
};
