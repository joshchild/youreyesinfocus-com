import archives from "../data/archives.json";
import legacyAliases from "../data/legacy-aliases.json";
import pageData from "../data/pages.json";
import postData from "../data/posts.json";
import { siteUrl } from "./site";

export interface ContentImage {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface ContentReference {
  name: string;
  slug: string;
  path: string;
}

export interface PostRecord {
  slug: string;
  path: string;
  canonical: string;
  title: string;
  seoTitle: string;
  description: string;
  publishedAt: string;
  modifiedAt: string;
  dateLabel: string;
  author: ContentReference;
  categories: ContentReference[];
  tags?: ContentReference[];
  excerpt: string;
  bodyHtml: string;
  featuredImage: ContentImage | null;
  externalPublication?: { heading: string; label: string; href: string } | null;
  noindex?: boolean;
}

export interface PageRecord {
  path: string;
  canonical: string;
  title: string;
  seoTitle: string;
  description: string;
  type: "page" | "portfolio";
  schemaType?: "MedicalWebPage" | "WebPage";
  image: ContentImage | null;
  bodyHtml: string;
  eyebrow?: string;
  heroHtml?: string;
  profile?: {
    name: string;
    credentials?: string;
    introHtml: string;
    biographyLeadHtml: string;
    biographyHtml: string;
  };
  noindex?: boolean;
  lastModified?: string;
  isPlaceholder?: boolean;
}

export interface ArchiveRecord {
  path: string;
  title: string;
  eyebrow: string;
  seoTitle: string;
  description: string;
  canonical: string;
  noindex: boolean;
  pageCount: number;
}

export const posts = (postData as PostRecord[]).toSorted(
  (left, right) => Date.parse(right.publishedAt) - Date.parse(left.publishedAt),
);
export const pages = pageData as PageRecord[];
export const postsByPath = new Map(posts.map((post) => [post.path, post]));
const pagesByPath = new Map(pages.map((page) => [page.path, page]));

const pageAliases = new Map(Object.entries(legacyAliases));
const blogFeatured =
  postsByPath.get(archives.blogFeatured.pinnedPath ?? "") ?? posts[0];

function archivePageSize(path: string) {
  return path === "/blog/" ? 30 : 10;
}

export function archivePostList(archive: ArchiveRecord) {
  if (archive.path === "/blog/") {
    return posts.filter((post) => post.path !== blogFeatured?.path);
  }
  return posts.filter((post) =>
    [post.author, ...post.categories, ...(post.tags ?? [])].some(
      (reference) => reference.path === archive.path,
    ),
  );
}

const archiveByPath = new Map<string, ArchiveRecord>(
  archives.archives.map((archive) => [archive.path, archive]),
);
for (const post of posts) {
  for (const reference of [
    post.author,
    ...post.categories,
    ...(post.tags ?? []),
  ]) {
    if (!archiveByPath.has(reference.path)) {
      const eyebrow = reference.path.startsWith("/author/")
        ? "All Posts By"
        : reference.path.startsWith("/tag/")
          ? "Tag"
          : "Category";
      archiveByPath.set(reference.path, {
        path: reference.path,
        title: reference.name,
        eyebrow,
        seoTitle: `${reference.name} - In Focus`,
        description: "",
        canonical: new URL(reference.path, siteUrl).href,
        noindex: eyebrow !== "Category",
        pageCount: 1,
      });
    }
  }
}

export const archiveRecords = [...archiveByPath.values()];
const archivePosts = new Map(
  archiveRecords.map((archive) => [archive.path, archivePostList(archive)]),
);

export function archivePagePath(base: string, number: number) {
  return number === 1 ? base : `${base}page/${number}/`;
}

export function archivePageCount(archive: ArchiveRecord) {
  const count = archivePosts.get(archive.path)?.length ?? 0;
  return Math.max(
    archive.pageCount,
    Math.ceil(count / archivePageSize(archive.path)),
  );
}

export function getArchivePage(path: string) {
  const pagination = path.match(/^(.*\/)page\/(\d+)\/$/);
  const base = pagination?.[1] ?? path;
  const number = Number(pagination?.[2] ?? 1);
  const archive = archiveByPath.get(base);
  if (!archive || number < 1 || number > archivePageCount(archive)) return null;

  const pageSize = archivePageSize(base);
  const archiveList = archivePosts.get(base) ?? [];
  return {
    archive,
    number,
    pageCount: archivePageCount(archive),
    items: archiveList.slice((number - 1) * pageSize, number * pageSize),
    featured: base === "/blog/" && number === 1 ? blogFeatured : undefined,
    featuredLabel: archives.blogFeatured.label,
  };
}

const blogExcerpts: Record<string, string> = archives.blogExcerpts;
export function blogExcerpt(post: PostRecord) {
  return (
    blogExcerpts[post.path] ?? (post.externalPublication ? "" : post.excerpt)
  );
}

export function allPaths() {
  const listingPaths = archiveRecords.flatMap((archive) => {
    const count = archivePageCount(archive);
    return [
      archive.path,
      ...Array.from(
        { length: count },
        (_, index) => `${archive.path}page/${index + 1}/`,
      ),
    ];
  });
  return [
    ...new Set([
      ...pagesByPath.keys(),
      ...postsByPath.keys(),
      ...pageAliases.keys(),
      ...listingPaths,
    ]),
  ].filter((path) => path !== "/");
}

export function getContent(path: string) {
  const post = postsByPath.get(path);
  if (post) return { kind: "post" as const, post };

  const archivePage = getArchivePage(path);
  if (archivePage) return { kind: "archive" as const, ...archivePage };

  const page = pagesByPath.get(pageAliases.get(path) ?? path);
  return page ? { kind: "page" as const, page } : null;
}
