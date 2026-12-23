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

Use [the local success redirect](http://127.0.0.1:3000/thank-you/?submitted=1) to test URL cleanup. The page removes the query string and fragment before the tag loads. Local builds send nothing. Only a single `submitted=1` marker qualifies. Anyone with that link can trigger the signal, so it cannot verify a booking.

The main booking buttons and **Schedule Now** on [the consultation page](https://youreyesinfocus.com/consultation/) open the same [Monday appointment request form](https://wkf.ms/4oKvd98) in a new tab. Keep their links in `data/homepage.json` and `data/pages.json` in sync.

The intended success redirect is `https://youreyesinfocus.com/thank-you/?submitted=1`. Deploying the site does not change the redirect in Monday. Keep the marker off ad landing pages, booking buttons and ordinary links. Never append form responses or patient details.

On production, [the Google tag](./app/components/google-analytics.mjs) loads on the clean confirmation page. It activates reporting only after [consuming the marker](./app/thank-you/lead-event.mjs) and only if the browser supplies no referrer or just an origin. This keeps referrer paths and form data out of the linked Ads request. Direct visits and refreshes do not send a confirmation page view.

The original GA4 property creates the key event `appointment_scheduled` from a page view of the confirmation URL. This represents an appointment request. Avoid adding a second lead event or counting the same request twice in Ads. Verify the Monday redirect, the GA4 event and the Google Ads conversion action separately before relying on attribution.

## Google Analytics and Google Ads

The production build uses the original WordPress site's Google tag ID, `G-L0GGETZXJT`, in `app/layout.tsx`. Its Google configuration lists the GA4 stream and Google Ads destination `AW-18093585173`. Load the tag once. Do not add a second Ads loader or a manual page view. The Firebase-linked stream `G-FSPXZBVE65` is separate and this build does not use it. Switching site tags does not unlink Firebase or move historical data.

The tag runs only on the production domain. It skips previews, missing pages, privacy opt-outs, data entry forms, `/patient-forms/`, `/referring-physicians/` and `/share-your-story/`. The site supplies the canonical page URL without query parameters and only the referrer's origin. It denies advertising storage, advertising user data and ad personalization, and requests Ads data redaction. This limits ad attribution.

The original tag configuration has two key events, `ads_conversion_Contact_Us_1` and `ads_conversion_Contact_Us_2`, for page views with paths starting with `/contact`. That includes the double-vision service page and its alias. The site skips these paths until the rules are corrected. Page visits alone do not confirm an appointment request.

Before release, review the original tag's automatic detection of contact details and the conversion rules with the account owner. Keep patient details out of Analytics and Ads. Verify the original GA4 stream in Realtime and check Ads diagnostics after deployment. Do not use a simulated submission on the live site.

## Verify the static export

```sh
npm run typecheck
npm run build
npm test
```

The static files are generated in `out/`. Local builds default to `noindex, nofollow` with production canonicals. The four original sitemap URLs are available under `/sitemap_index.xml`.

## Release to production

Push the reviewed changes to [GitHub main](https://github.com/joshchild/youreyesinfocus-com/tree/main) and verify the commit SHA. After release approval, build that exact commit in a clean checkout with `SITE_ALLOW_INDEXING=true` for both the build and tests. Follow the [Firebase Hosting release steps](./AGENTS.md#firebase-hosting-releases) to deploy the `website` target in project `youreyesinfocus-com` and verify [youreyesinfocus.com](https://youreyesinfocus.com/).
