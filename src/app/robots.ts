import type { MetadataRoute } from "next";
import { SITE_URL } from "@/config/site";

/** Lets every search engine in and shows it the list of pages. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: new URL("/sitemap.xml", SITE_URL).href,
  };
}
