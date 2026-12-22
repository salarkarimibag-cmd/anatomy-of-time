import { MODEL_CREDITS, PORTFOLIO_URL } from "@/config/credits";

const linkStyle = "underline underline-offset-4 hover:text-foreground";

export function Footer() {
  return (
    <footer className="relative flex flex-col gap-4 border-t border-foreground/10 bg-background px-10 py-12 text-sm text-foreground/70 lg:px-20">
      <p>
        An unofficial concept project. It is not affiliated with or endorsed by
        Fossil or Miyota.
      </p>
      <ul className="flex flex-col gap-1">
        {MODEL_CREDITS.map((model) => (
          <li key={model.url}>
            3D model:{" "}
            <a href={model.url} className={linkStyle}>
              {model.title}
            </a>{" "}
            by {model.author},{" "}
            <a href={model.licenseUrl} className={linkStyle}>
              {model.license}
            </a>
            {model.isModified && ", modified"}.
          </li>
        ))}
      </ul>
      <p>
        <a href={PORTFOLIO_URL} className={linkStyle}>
          See my portfolio
        </a>
      </p>
    </footer>
  );
}
