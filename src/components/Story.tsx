import { STORY } from "@/config/story";
import type { Dictionary } from "@/dictionaries/types";
import { StrapPicker } from "./StrapPicker";
import { TurnArea } from "./TurnArea";

export function Story({ dictionary }: { dictionary: Dictionary }) {
  return STORY.map(({ shot, screens }, index) => {
    const Heading = index === 0 ? "h1" : "h2";
    const isFinal = shot === "final";
    const { title, text } = dictionary.story[shot];

    return (
      <section key={shot} style={{ height: `${screens * 100}vh` }}>
        <div className="sticky top-0 flex h-screen items-center">
          <div className="flex max-w-xl flex-col gap-4 px-10 lg:px-20">
            {/* Negative tracking would break the joined Persian letters. */}
            <Heading className="text-5xl font-light lg:text-6xl ltr:tracking-tight">
              {title}
            </Heading>
            <p className="text-lg text-foreground/70">{text}</p>
            {isFinal && <StrapPicker words={dictionary.strap} />}
          </div>
          {isFinal && <TurnArea words={dictionary.turn} />}
        </div>
      </section>
    );
  });
}
