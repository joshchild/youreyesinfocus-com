import {
  archivePagePath,
  blogExcerpt,
  getContent,
  type ContentImage,
  type PageRecord,
  type PostRecord,
} from "../content";
import { localHref } from "../routing";
import { siteUrl } from "../site";
import FinancingView from "./financing-view";
import KeratoconusView from "./keratoconus-view";
import PhotoFrame from "./photo-frame";
import RichContent from "./rich-content";
import ScleralLens from "./scleral-lens";
import ServicesView from "./services-view";
import TestimonialGrid from "./testimonial-grid";
import TravelGuide from "./travel-guide";

type Content = NonNullable<ReturnType<typeof getContent>>;
type ArchivePage = Extract<Content, { kind: "archive" }>;

function Cover({
  image,
  priority = false,
}: {
  image: ContentImage;
  priority?: boolean;
}) {
  return (
    <img
      src={image.src}
      alt={image.alt}
      width={image.width || undefined}
      height={image.height || undefined}
      fetchPriority={priority ? "high" : undefined}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
    />
  );
}

function ProfileHero({
  page,
  profile,
}: {
  page: PageRecord;
  profile: NonNullable<PageRecord["profile"]>;
}) {
  return (
    <header className="profile-hero">
      <div className="shell">
        <div className="profile-heading">
          <div className="profile-name">
            <p className="eyebrow">About Me</p>
            <h1>{profile.name}</h1>
            {profile.credentials && (
              <p className="profile-credentials">{profile.credentials}</p>
            )}
          </div>
          {page.image && (
            <PhotoFrame path={page.path} className="profile-portrait">
              <Cover image={page.image} priority />
            </PhotoFrame>
          )}
          <div className="profile-intro">
            <h2>{page.title}</h2>
            <RichContent html={profile.introHtml} canonical={page.canonical} />
            <a className="action action-dark profile-link" href="#biography">
              Continue reading <span aria-hidden="true">↓</span>
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}

function PageView({ page }: { page: PageRecord }) {
  return (
    <article className="interior">
      {page.profile ? (
        <>
          <ProfileHero page={page} profile={page.profile} />
          <section
            className="profile-biography"
            id="biography"
            aria-label="Biography"
            tabIndex={-1}
          >
            <div className="shell profile-biography-layout">
              <RichContent
                className="profile-biography-lead"
                html={page.profile.biographyLeadHtml}
                canonical={page.canonical}
              />
              <RichContent
                className="profile-biography-copy"
                html={page.profile.biographyHtml}
                canonical={page.canonical}
              />
            </div>
          </section>
        </>
      ) : (
        <header
          className={`interior-hero${page.image ? " interior-hero-with-image" : ""}`}
        >
          <div className="shell interior-heading">
            <div>
              {page.eyebrow && <p className="eyebrow">{page.eyebrow}</p>}
              <h1>{page.title}</h1>
              {page.heroHtml && (
                <RichContent html={page.heroHtml} canonical={page.canonical} />
              )}
            </div>
            {page.image && (
              <PhotoFrame path={page.path} className="interior-cover">
                <Cover image={page.image} priority />
              </PhotoFrame>
            )}
          </div>
        </header>
      )}
      {page.bodyHtml && (
        <div className="shell interior-body" id="page-content">
          {page.path === "/scleral-contact-lenses/" && <ScleralLens />}
          {page.path === "/testimonials/" ? (
            <TestimonialGrid html={page.bodyHtml} canonical={page.canonical} />
          ) : (
            <RichContent html={page.bodyHtml} canonical={page.canonical} />
          )}
        </div>
      )}
    </article>
  );
}

function ArticleView({ post }: { post: PostRecord }) {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    mainEntityOfPage: post.canonical,
    headline: post.title,
    description: post.description,
    author: {
      "@type": "Organization",
      name: post.author.name,
      url: new URL(post.author.path, siteUrl).href,
    },
    datePublished: post.publishedAt,
    dateModified: post.modifiedAt,
    image: post.featuredImage
      ? new URL(post.featuredImage.src, siteUrl).href
      : undefined,
  };

  return (
    <article className="interior article-detail">
      {post.bodyHtml && !post.externalPublication && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData).replaceAll("<", "\\u003c"),
          }}
        />
      )}
      <header className="interior-hero article-heading">
        <div className="shell">
          {post.categories.length > 0 && (
            <ul className="content-categories" aria-label="Categories">
              {post.categories.map((category) => (
                <li key={category.path}>
                  <a href={category.path}>{category.name}</a>
                </li>
              ))}
            </ul>
          )}
          <h1>{post.title}</h1>
          <div className="byline">
            <a rel="author" href={post.author.path}>
              {post.author.name}
            </a>
            <time dateTime={post.publishedAt}>{post.dateLabel}</time>
          </div>
        </div>
      </header>
      <div className="shell article-body">
        {post.featuredImage && (
          <div className="article-cover">
            <Cover image={post.featuredImage} priority />
          </div>
        )}
        {post.bodyHtml && (
          <RichContent html={post.bodyHtml} canonical={post.canonical} />
        )}
        {post.externalPublication && (
          <section className="rich-content publication-link">
            <h2>{post.externalPublication.heading}</h2>
            <a href={localHref(post.externalPublication.href)}>
              {post.externalPublication.label}
            </a>
          </section>
        )}
        {Boolean(post.tags?.length) && (
          <ul className="content-categories article-tags" aria-label="Tags">
            {post.tags?.map((tag) => (
              <li key={tag.path}>
                <a href={tag.path}>{tag.name}</a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}

function ListingCard({
  post,
  showExcerpt,
}: {
  post: PostRecord;
  showExcerpt: boolean;
}) {
  const destination = post.externalPublication?.href || post.path;
  const excerpt = showExcerpt && blogExcerpt(post);
  return (
    <article className="listing-card">
      {post.featuredImage && (
        <div className="listing-cover">
          <Cover image={post.featuredImage} />
        </div>
      )}
      <div className="listing-copy">
        {post.categories.length > 0 && (
          <ul className="content-categories" aria-label="Categories">
            {post.categories.map((category) => (
              <li key={category.path}>
                <a href={category.path}>{category.name}</a>
              </li>
            ))}
          </ul>
        )}
        <h2>
          <a href={localHref(destination)}>{post.title}</a>
        </h2>
        {excerpt && <p>{excerpt}</p>}
        <div className="byline">
          <a rel="author" href={post.author.path}>
            {post.author.name}
          </a>
          <time dateTime={post.publishedAt}>{post.dateLabel}</time>
        </div>
      </div>
    </article>
  );
}

function ArchiveView({
  archive,
  number,
  pageCount,
  items,
  featured,
  featuredLabel,
}: ArchivePage) {
  const visible = new Set([
    1,
    number - 2,
    number - 1,
    number,
    number + 1,
    number + 2,
    pageCount,
  ]);
  const pageNumbers = [...visible]
    .filter((entry) => entry >= 1 && entry <= pageCount)
    .sort((a, b) => a - b);
  const isBlog = archive.path === "/blog/";
  const featuredHref =
    featured && localHref(featured.externalPublication?.href || featured.path);
  const featuredExcerpt = featured && blogExcerpt(featured);

  return (
    <>
      <header className="interior-hero archive-heading">
        <div className="shell interior-heading">
          <div>
            {archive.eyebrow && <p className="eyebrow">{archive.eyebrow}</p>}
            <h1>{archive.title}</h1>
          </div>
        </div>
      </header>
      {featured && featuredHref && (
        <section
          className="shell featured-story"
          aria-labelledby="featured-story-title"
        >
          {featured.featuredImage && (
            <div className="featured-cover">
              <Cover image={featured.featuredImage} priority />
            </div>
          )}
          <div className="featured-copy">
            <p className="byline">
              <span>
                By{" "}
                <a href={featured.author.path} rel="author">
                  {featured.author.name}
                </a>
              </span>
              {featured.categories[0] && (
                <span>
                  In{" "}
                  <a href={featured.categories[0].path}>
                    {featured.categories[0].name}
                  </a>
                </span>
              )}
            </p>
            <h2 id="featured-story-title">
              <a href={featuredHref}>{featured.title}</a>
            </h2>
            {featuredExcerpt && <p>{featuredExcerpt}</p>}
            <a className="action action-lilac" href={featuredHref}>
              {featuredLabel}
            </a>
          </div>
        </section>
      )}
      <div className="shell archive-content">
        <div className="listing-grid">
          {items.map((post) => (
            <ListingCard key={post.path} post={post} showExcerpt={isBlog} />
          ))}
        </div>
        {pageCount > 1 && (
          <nav className="pagination" aria-label="Pagination Navigation">
            <ul>
              {number > 1 && (
                <li>
                  <a href={archivePagePath(archive.path, number - 1)}>
                    Previous
                  </a>
                </li>
              )}
              {pageNumbers.map((page, index) => (
                <li key={page}>
                  {index > 0 && page > pageNumbers[index - 1] + 1 && (
                    <span aria-hidden="true" className="page-spacer">
                      …
                    </span>
                  )}
                  {page === number ? (
                    <span aria-current="page">{page}</span>
                  ) : (
                    <a
                      href={archivePagePath(archive.path, page)}
                      aria-label={`Page ${page}`}
                    >
                      {page}
                    </a>
                  )}
                </li>
              ))}
              {number < pageCount && (
                <li>
                  <a href={archivePagePath(archive.path, number + 1)}>Next</a>
                </li>
              )}
            </ul>
          </nav>
        )}
      </div>
    </>
  );
}

export default function ContentView({ content }: { content: Content }) {
  switch (content.kind) {
    case "archive":
      return <ArchiveView {...content} />;
    case "post":
      return <ArticleView post={content.post} />;
    case "page":
      if (content.page.path === "/keratoconus/") {
        return <KeratoconusView page={content.page} />;
      }
      if (content.page.path === "/financing-payment-options/") {
        return <FinancingView page={content.page} />;
      }
      if (content.page.path === "/out-of-town-patients/") {
        return <TravelGuide page={content.page} />;
      }
      return content.page.path === "/complete-list-of-services/" ? (
        <ServicesView page={content.page} />
      ) : (
        <PageView page={content.page} />
      );
  }
}
