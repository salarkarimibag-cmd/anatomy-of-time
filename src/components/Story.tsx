import { STORY } from "@/config/story";
import { StrapPicker } from "./StrapPicker";
import { TurnArea } from "./TurnArea";

export function Story() {
  return STORY.map(({ shot, screens, title, text }, index) => {
    const Heading = index === 0 ? "h1" : "h2";
    const isFinal = shot === "final";

    return (
      <section key={shot} style={{ height: `${screens * 100}vh` }}>
        <div className="sticky top-0 flex h-screen items-center">
          <div className="flex max-w-xl flex-col gap-4 px-10 lg:px-20">
            <Heading className="text-5xl font-light tracking-tight lg:text-6xl">
              {title}
            </Heading>
            <p className="text-lg text-foreground/70">{text}</p>
            {isFinal && <StrapPicker />}
          </div>
          {isFinal && <TurnArea />}
        </div>
      </section>
    );
  });
}
