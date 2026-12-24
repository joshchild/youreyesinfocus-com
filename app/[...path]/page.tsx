import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Booking from "../components/booking";
import ContentView from "../components/content-view";
import { allPaths, archivePagePath, getContent } from "../content";
import { allowIndexing, siteUrl } from "../site";
import { routePath } from "../routing";

export const dynamicParams = false;
type RouteProps = { params: Promise<{ path: string[] }> };

export function generateStaticParams() {
  return allPaths().map((path) => ({
    path: path.split("/").filter(Boolean).map(decodeURIComponent),
  }));
}

export async function generateMetadata({
  params,
}: RouteProps): Promise<Metadata> {
  const path = routePath((await params).path);
  const content = getContent(path);
  if (!content) return {};

  if (content.kind === "archive") {
    const { archive, number } = content;
    const title = archive.seoTitle || archive.title;
    const canonicalPath = archivePagePath(archive.path, number);
    const canonical =
      number === 1 && archive.canonical
        ? archive.canonical
        : new URL(canonicalPath, siteUrl).href;
    return {
      title: number === 1 ? title : `${title} - Page ${number}`,
      description: archive.description || undefined,
      alternates: { canonical },
      robots: {
        index: allowIndexing && !archive.noindex,
        follow: allowIndexing,
      },
    };
  }

  const record = content.kind === "post" ? content.post : content.page;
  const canonical = record.canonical || new URL(record.path, siteUrl).href;
  const title = record.seoTitle || record.title;
  const description = record.description || undefined;
  const image =
    content.kind === "post" ? content.post.featuredImage : content.page.image;
  const openGraph = {
    url: canonical,
    siteName: "In Focus",
    locale: "en_US",
    title,
    description,
    images: image
      ? [
          {
            url: image.src,
            width: image.width,
            height: image.height,
            alt: image.alt,
          },
        ]
      : undefined,
  };

  return {
    title,
    description,
    alternates: { canonical },
    robots: { index: allowIndexing && !record.noindex, follow: allowIndexing },
    openGraph:
      content.kind === "post"
        ? {
            ...openGraph,
            type: "article",
            publishedTime: content.post.publishedAt,
            modifiedTime: content.post.modifiedAt,
            authors: [new URL(content.post.author.path, siteUrl).href],
          }
        : { ...openGraph, type: "website" },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      images: image ? [image.src] : undefined,
    },
  };
}

export default async function LocalRoute({ params }: RouteProps) {
  const content = getContent(routePath((await params).path));
  if (!content) notFound();

  const page = content.kind === "page" ? content.page : null;
  const pageSchema = page?.schemaType && {
    "@context": "https://schema.org",
    "@type": page.schemaType,
    "@id": `${page.canonical}#page`,
    url: page.canonical,
    name: page.title,
    description: page.description,
    publisher: { "@id": `${siteUrl}#practice`, "@type": "MedicalClinic", name: "In Focus" },
  };

  return (
    <main id="main" tabIndex={-1}>
      {pageSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(pageSchema).replaceAll("<", "\\u003c"),
          }}
        />
      )}
      <ContentView content={content} />
      <Booking />
    </main>
  );
}
