import { sectionSitemap } from "../sitemaps";

export const dynamic = "force-static";

export function GET() {
  return sectionSitemap("portfolio");
}
