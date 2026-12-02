import homepage from "../../data/homepage.json";
import highlights from "../../data/blog.json";
import { postsByPath } from "../content";
import { localHref } from "../routing";

export default function Blog() {
  const { blog } = homepage;
  const highlightsWithPosts = highlights.flatMap(({ path, image }) => {
    const post = postsByPath.get(path);
    return post ? [{ post, image }] : [];
  });

  return (
    <section
      className="blog section-space"
      id="blog"
      aria-labelledby="blog-title"
    >
      <div className="shell">
        <div className="blog-header">
          <h2 id="blog-title">
            <a href={localHref(blog.archive.href)}>{blog.archive.label}</a>
          </h2>
          <details className="blog-filter" name="blog-filters">
            <summary>{blog.filterLabel}</summary>
            <ul>
              {blog.filters.map((filter) => (
                <li key={filter.slug}>
                  <a href={localHref(filter.href)}>{filter.label}</a>
                </li>
              ))}
            </ul>
          </details>
        </div>
        <div className="blog-grid">
          {highlightsWithPosts.map(({ post, image }, index) => (
            <article className="post" key={post.path}>
              <div className="post-picture">
                <img
                  src={image.src}
                  srcSet={`${image.mediumSrc} ${image.mediumWidth}w, ${image.src} ${image.width}w`}
                  sizes={
                    index === 0
                      ? "(max-width: 840px) 91vw, (max-width: 1395px) 46vw, 632px"
                      : "(max-width: 440px) 91vw, (max-width: 840px) 45vw, (max-width: 1395px) 22vw, 315px"
                  }
                  alt={image.alt}
                  width={image.width}
                  height={image.height}
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <div className="post-body">
                {post.categories[0] && (
                  <a className="post-category" href={post.categories[0].path}>
                    {post.categories[0].name}
                  </a>
                )}
                <h3>
                  <a href={post.path}>{post.title}</a>
                </h3>
                <p>
                  <a href={post.author.path}>{post.author.name}</a>{" "}
                  <time dateTime={post.publishedAt}>{post.dateLabel}</time>
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
