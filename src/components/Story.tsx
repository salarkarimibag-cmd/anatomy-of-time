import { STORY } from "@/config/story";
import type { Dictionary } from "@/dictionaries/types";
import { StrapPicker } from "./StrapPicker";
import { TurnArea } from "./TurnArea";

export function Story({ dictionary }: { dictionary: Dictionary }) {
  return STORY.map(({ shot, screens, restsAt }, index) => {
    const Heading = index === 0 ? "h1" : "h2";
    const isFinal = shot === "final";
    const { title, text } = dictionary.story[shot];

    return (
      <section
        key={shot}
        className="relative"
        style={{ height: `${screens * 100}svh` }}
      >
        <div className="sticky top-0 flex h-svh items-center portrait:items-end portrait:pb-16">
          <div
            data-story-text
            className="flex flex-col gap-4 px-10 max-xs:px-6 lg:px-20 landscape:w-[44vw] landscape:gap-6 landscape:pe-0"
          >
            <Heading className="font-display text-(length:--text-title) leading-[1.05] font-normal text-balance rtl:leading-[1.3]">
              {title}
            </Heading>
            {/* On a wide screen it ends before the watch, also when the window is small. */}
            <p className="text-lg text-balance text-foreground/70 landscape:max-w-[34vw] landscape:lg:text-xl">
              {text}
            </p>
            {isFinal && <StrapPicker words={dictionary.strap} />}
          </div>
          {isFinal && <TurnArea words={dictionary.turn} />}
        </div>
        <span
          id={shot}
          className="absolute"
          style={{ top: `${restsAt * 100}svh` }}
        />
      </section>
    );
  });
}
