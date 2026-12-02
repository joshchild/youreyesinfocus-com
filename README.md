# Your Eyes In Focus

The Next.js site is a static export. It preserves the public WordPress paths and uses DM Sans, the practice's brand palette, and locally stored media.

## Run locally

Use Node.js 20.9 or later.

```sh
npm ci
npm run dev
```

Open [the local preview](http://127.0.0.1:3000/).

## Update content

- `data/posts.json` is the blog source. Each post has its existing path, canonical, author, dates, categories, article HTML, metadata, and media references. Keep published paths stable. New posts appear in the blog and matching archives automatically.
- `data/blog.json` selects the homepage highlights and their image sizes. The titles, dates, and authors come from the same post records as the articles.
- `data/pages.json` contains the other pages and portfolio. `data/homepage.json` contains the homepage copy and shared navigation, booking, and footer copy.
- `data/archives.json` contains the source archive labels and featured blog excerpt. `data/source-routes.json` lists the WordPress source URLs used for migration checks.
- Store article media in `public/` and use a site-relative URL in the JSON. The renderer sanitizes imported markup before it reaches the page.

## Verify the static export

```sh
npm run typecheck
npm run build
npm test
```

The static files are generated in `out/`. Builds default to `noindex, nofollow` with production canonicals. The four original sitemap URLs are available under `/sitemap_index.xml`. See [AGENTS.md](./AGENTS.md) for Firebase release approval and the indexing changes required at domain cutover.
