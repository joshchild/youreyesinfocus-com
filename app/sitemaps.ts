import source from "../data/source-routes.json";
import { archiveRecords, pages, posts } from "./content";
import { siteUrl } from "./site";

const namespaces = "http://www.sitemaps.org/schemas/sitemap/0.9";
export const sitemapKinds = ["post", "page", "portfolio", "category"] as const;
type SitemapKind = (typeof sitemapKinds)[number];

function xmlText(text: string) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function response(xml: string) {
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n${xml}`, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}

export function sitemapIndex() {
  const entries = sitemapKinds.map(
    (kind) =>
      `<sitemap><loc>${new URL(`${kind}-sitemap.xml`, siteUrl)}</loc></sitemap>`,
  );
  return response(
    `<sitemapindex xmlns="${namespaces}">\n${entries.join("\n")}\n</sitemapindex>`,
  );
}

export function sectionSitemap(kind: SitemapKind) {
  const records =
    kind === "post"
      ? posts
          .filter((post) => !post.noindex)
          .map((post) => ({ path: post.path, date: post.modifiedAt }))
      : kind === "category"
        ? archiveRecords
            .filter(
              (entry) => entry.path.startsWith("/category/") && !entry.noindex,
            )
            .map((entry) => ({ path: entry.path, date: undefined }))
        : [
            ...(kind === "page"
              ? source.page
                  .filter((path) => path === "/" || path === "/blog/")
                  .map((path) => ({ path, date: undefined }))
              : []),
            ...pages
              .filter((page) => page.type === kind && !page.noindex)
              .map((page) => ({ path: page.path, date: page.lastModified })),
          ];
  const entries = records.map(
    ({ path, date }) =>
      `<url><loc>${xmlText(new URL(path, siteUrl).href)}</loc>${date ? `<lastmod>${xmlText(date)}</lastmod>` : ""}</url>`,
  );
  return response(
    `<urlset xmlns="${namespaces}">\n${entries.join("\n")}\n</urlset>`,
  );
}
