import { MODEL_CREDITS, PORTFOLIO_URL } from "@/config/credits";
import type { Dictionary } from "@/dictionaries/types";

type FooterLinkProps = {
  href: string;
  /** Padding above and below: more to touch, without moving anything. */
  touchPadding: "py-1" | "py-3";
  children: React.ReactNode;
};

/** The thin line shows that this is a link before the mouse reaches it. */
function FooterLink({ href, touchPadding, children }: FooterLinkProps) {
  return (
    <a
      href={href}
      className={`${touchPadding} transition-colors hover:text-foreground`}
    >
      <span className="minute-scale border-b border-foreground/40 pb-0.5">
        {children}
      </span>
    </a>
  );
}

/** `bdi` keeps Latin names from disturbing the order of a Persian sentence. */
export function Footer({ words }: { words: Dictionary["footer"] }) {
  return (
    <footer className="relative flex flex-col gap-4 border-t border-foreground/10 bg-background px-10 py-12 text-sm text-foreground/70 lg:px-20">
      <p>{words.disclaimer}</p>
      <ul className="flex flex-col gap-1">
        {MODEL_CREDITS.map((model) => (
          <li key={model.url}>
            {words.model}{" "}
            <FooterLink href={model.url} touchPadding="py-1">
              <bdi>{model.title}</bdi>
            </FooterLink>{" "}
            {words.author} <bdi>{model.author}</bdi>. {words.license}{" "}
            <FooterLink href={model.licenseUrl} touchPadding="py-1">
              <bdi>{model.license}</bdi>
            </FooterLink>
            . {model.isModified && words.modified}
          </li>
        ))}
      </ul>
      <p>
        <FooterLink href={PORTFOLIO_URL} touchPadding="py-3">
          {words.portfolio}
        </FooterLink>
      </p>
    </footer>
  );
}
