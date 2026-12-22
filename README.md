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
- The homepage shows the five newest posts. `data/blog.json` supplies optional image overrides. The blog features the newest post unless `blogFeatured.pinnedPath` in `data/archives.json` selects another. Follow the [blog workflow](./AGENTS.md#blog-posts) for local drafts and review.
- `data/pages.json` contains the other pages and portfolio. `data/homepage.json` contains the homepage copy and shared navigation, booking, and footer copy.
- `data/archives.json` contains the source archive labels and featured blog excerpt. `data/source-routes.json` lists the WordPress source URLs used for migration checks.
- Store article media in `public/` and use a site-relative URL in the JSON. The renderer sanitizes imported markup before it reaches the page.

## Appointment requests

Preview [the thank-you page](http://127.0.0.1:3000/thank-you/) without recording a lead. It stays out of navigation and the sitemaps and has a permanent `noindex` directive.

Use [the local success redirect](http://127.0.0.1:3000/thank-you/?submitted=1) to simulate a successful submission. The page removes the query string, then queues `{ event: "generate_lead" }` once in `window.dataLayer`. Refreshing the clean URL does not repeat the event. This is a redirect signal. Anyone opening the marked URL can trigger it.

The intended success destination for both Monday forms is `https://youreyesinfocus.com/thank-you/?submitted=1`. The main booking button (`wkf.ms/4oKvd98`) and the consultation page (`wkf.ms/4msT10c`) use different forms. Deploying the site does not change their redirect settings. Keep the marker off ad landing pages, booking buttons and ordinary links. Never append form responses or patient details.

The site does not send this event to an analytics provider. When connecting reporting, count the event once and avoid counting page views as another conversion. Test paid and organic attribution separately across the external form before relying on channel reports.

## Verify the static export

```sh
npm run typecheck
npm run build
npm test
```

The static files are generated in `out/`. Local builds default to `noindex, nofollow` with production canonicals. The four original sitemap URLs are available under `/sitemap_index.xml`.

## Release to production

Push the reviewed changes to [GitHub main](https://github.com/joshchild/youreyesinfocus-com/tree/main) and verify the commit SHA. After release approval, build that exact commit in a clean checkout with `SITE_ALLOW_INDEXING=true` for both the build and tests. Follow the [Firebase Hosting release steps](./AGENTS.md#firebase-hosting-releases) to deploy the `website` target in project `youreyesinfocus-com` and verify [youreyesinfocus.com](https://youreyesinfocus.com/).
