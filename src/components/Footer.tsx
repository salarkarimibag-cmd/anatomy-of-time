import { MODEL_CREDITS, PORTFOLIO_URL } from "@/config/credits";
import type { Dictionary } from "@/dictionaries/types";

const linkStyle = "underline underline-offset-4 hover:text-foreground";

/** `bdi` keeps Latin names from disturbing the order of a Persian sentence. */
export function Footer({ words }: { words: Dictionary["footer"] }) {
  return (
    <footer className="relative flex flex-col gap-4 border-t border-foreground/10 bg-background px-10 py-12 text-sm text-foreground/70 lg:px-20">
      <p>{words.disclaimer}</p>
      <ul className="flex flex-col gap-1">
        {MODEL_CREDITS.map((model) => (
          <li key={model.url}>
            {words.model}{" "}
            <a href={model.url} className={linkStyle}>
              <bdi>{model.title}</bdi>
            </a>{" "}
            {words.author} <bdi>{model.author}</bdi>. {words.license}{" "}
            <a href={model.licenseUrl} className={linkStyle}>
              <bdi>{model.license}</bdi>
            </a>
            . {model.isModified && words.modified}
          </li>
        ))}
      </ul>
      <p>
        <a href={PORTFOLIO_URL} className={linkStyle}>
          {words.portfolio}
        </a>
      </p>
    </footer>
  );
}
