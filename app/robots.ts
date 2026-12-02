import type { MetadataRoute } from "next";
import { allowIndexing, siteUrl } from "./site";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: allowIndexing
      ? new URL("sitemap_index.xml", siteUrl).href
      : undefined,
  };
}
