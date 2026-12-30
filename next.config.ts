import type { NextConfig } from "next";
import { DEFAULT_LOCALE, LOCALE_NAMES } from "./src/config/locales";

const ANY_LOCALE = LOCALE_NAMES.join("|");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The root layout depends on the language, so 404 needs a page of its own.
  experimental: { globalNotFound: true },
  redirects() {
    return [
      { source: "/", destination: `/${DEFAULT_LOCALE}`, permanent: false },
    ];
  },
  rewrites() {
    return [
      // Next.js would take /xyz for a language and show its own plain 404. An
      // address that matches no route at all gets src/app/global-not-found.tsx.
      {
        source: `/:unknown((?!(?:${ANY_LOCALE})$)[^/]+)`,
        destination: "/not/found",
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
