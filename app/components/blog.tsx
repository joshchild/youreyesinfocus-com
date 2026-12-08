import homepage from "../../data/homepage.json";
import imageOverrides from "../../data/blog.json";
import { posts } from "../content";
import { localHref } from "../routing";

const imagesByPath = new Map(imageOverrides.map(({ path, image }) => [path, image]));
const recentPosts = posts.slice(0, 5).map((post) => {
  const override = imagesByPath.get(post.path);
  return {
    post,
    image: override ?? post.featuredImage,
    srcSet: override
      ? `${override.mediumSrc} ${override.mediumWidth}w, ${override.src} ${override.width}w`
      : undefined,
  };
});

export default function Blog() {
  const { blog } = homepage;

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
          {recentPosts.map(({ post, image, srcSet }, index) => (
            <article className="post" key={post.path}>
              <div className="post-picture">
                {image && (
                  <img
                    src={image.src}
                    srcSet={srcSet}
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
                )}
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
