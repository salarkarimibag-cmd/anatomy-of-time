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
      <section key={shot} style={{ height: `${screens * 100}svh` }}>
        <div className="sticky top-0 flex h-svh items-center portrait:items-end portrait:pb-16">
          <div
            data-story-text
            className="flex max-w-xl flex-col gap-4 px-10 lg:px-20"
          >
            <Heading className="font-display text-5xl font-normal text-balance max-sm:portrait:text-4xl min-[90rem]:text-6xl">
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
