import source from "../data/source-routes.json";
import legacyAliases from "../data/legacy-aliases.json";
import { siteUrl } from "./site";

const siteHost = new URL(siteUrl).hostname;
const localPaths = new Set([
  ...Object.values(source).flat(),
  ...Object.keys(legacyAliases),
  // New practice pages are outside the original migration inventory.
  "/keratoconus/",
]);

export function routePath(segments: string[]) {
  return `/${segments.map((segment) => encodeURIComponent(decodeURIComponent(segment))).join("/")}/`;
}

export function localHref(href: string, base = siteUrl): string {
  const value = href.trim();
  if (!value || value.startsWith("#")) return value;
  if (/^office@youreyesinfocus\.com\.?$/i.test(value)) {
    return "mailto:office@youreyesinfocus.com";
  }
  if (/^\(https?:\/{1,2}www\.instagram\.com\/eyesplain\/?\)$/i.test(value)) {
    return "https://www.instagram.com/eyesplain/";
  }

  let url: URL;
  try {
    url = new URL(value, base);
  } catch {
    return value;
  }

  const sameSite =
    url.hostname === siteHost || url.hostname === `www.${siteHost}`;
  if (!sameSite || (url.protocol !== "https:" && url.protocol !== "http:")) {
    return value;
  }
  if (/^\/(?:images|media)\//.test(url.pathname)) {
    return `${url.pathname}${url.search}${url.hash}`;
  }

  const path = url.pathname.endsWith("/") ? url.pathname : `${url.pathname}/`;
  const archiveBase = path.replace(/page\/\d+\/$/, "");
  const isContent = /^\/(?:post|category|author|tag)\/[\w%-]+\/$/.test(
    archiveBase,
  );
  if (
    localPaths.has(path) ||
    (localPaths.has(archiveBase) && archiveBase !== "/") ||
    isContent
  ) {
    return `${path}${url.search}${url.hash}`;
  }
  return url.href;
}
