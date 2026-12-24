# Your Eyes In Focus

[youreyesinfocus.com](https://youreyesinfocus.com/) runs on **Next.js and Firebase Hosting**. This repository holds the pages, blog posts, media and site code. WordPress is retired. Existing public URLs were preserved during the migration.

The shared branch is [GitHub main](https://github.com/joshchild/youreyesinfocus-com/tree/main). Next.js generates a static site in `out/`. Publishing requires a separate Firebase Hosting deployment after review.

## Run locally

Use Node.js 20.9 or later and npm. Run commands from the directory containing `package.json`. Run `npm ci` on a fresh checkout or after the lockfile changes.

```sh
npm ci
npm run dev
```

Open the URL printed by Next.js, usually [http://127.0.0.1:3000/](http://127.0.0.1:3000/). Leave `SITE_ALLOW_INDEXING` unset or false for local work. This keeps search indexing and the Google tag off during review.

## Update content

| What to change | Where to work |
| --- | --- |
| Homepage copy, shared navigation, booking link, office details and footer | [data/homepage.json](./data/homepage.json) |
| Homepage layout, search metadata and structured data | [app/page.tsx](./app/page.tsx) and [app/home.css](./app/home.css) |
| Interior pages, portfolio, titles and search metadata | [data/pages.json](./data/pages.json) and [app/components/content-view.tsx](./app/components/content-view.tsx) |
| [Financing and payment options](https://youreyesinfocus.com/financing-payment-options/) | [data/financing.json](./data/financing.json) for payment methods, plans and FAQs, [financing-view.tsx](./app/components/financing-view.tsx) and [financing-view.module.css](./app/components/financing-view.module.css) for layout, and `data/pages.json` for the title, metadata and photo |
| Framed photos and card icons | [photo-frame.tsx](./app/components/photo-frame.tsx) selects an outline color by page. [accents.css](./app/accents.css) styles the photos and icon backgrounds. The service and information icons live in [public/images/icons/](./public/images/icons/). |
| [Scottsdale travel guide](https://youreyesinfocus.com/out-of-town-patients/) | [data/scottsdale-guide.json](./data/scottsdale-guide.json) for destinations and credits, `data/pages.json` for the title, metadata and cover, and [public/images/scottsdale/](./public/images/scottsdale/) for photos |
| Travel guide layout and filters | [travel-guide.tsx](./app/components/travel-guide.tsx), [guide-places.tsx](./app/components/guide-places.tsx) and [travel-guide.module.css](./app/components/travel-guide.module.css) |
| Blog articles and featured images | [data/posts.json](./data/posts.json) and [public/images/](./public/images/) |
| Homepage blog image overrides, archive labels, excerpt overrides and pinned article | [data/blog.json](./data/blog.json) and [data/archives.json](./data/archives.json) |
| Appointment confirmation and lead signal | [app/thank-you/](./app/thank-you/) |

Keep existing paths and trailing slashes stable. [data/legacy-aliases.json](./data/legacy-aliases.json) maps old paths to current pages. [data/source-routes.json](./data/source-routes.json) records the original migration inventory. Leave it unchanged when adding posts. The site builds [sitemaps](./app/sitemaps.ts) from the content records.

Use site-relative URLs for assets, such as `/images/scottsdale/sugar-bowl.webp` for a file under `public/images/scottsdale/`. Include accurate dimensions and alt text. Preserve photo credits and licenses when replacing guide images. The [rich content renderer](./app/components/rich-content.tsx) sanitizes imported HTML.

## Blog posts

**Every record in `data/posts.json` is published when its build goes live.** Future dates affect ordering, and `noindex` controls search visibility. Neither keeps a draft private. Keep unapproved posts and their media out of the release.

Use the [blog workflow](./AGENTS.md#blog-posts) for local drafts, copy approval, checks and the plain-text email for Dr. Morrison after publication. Each post supplies its path, canonical URL, author, dates, categories, HTML, metadata, excerpt and featured image. The site generates the article and matching archives automatically.

The homepage shows the five newest posts. The blog features the newest unless `blogFeatured.pinnedPath` in `data/archives.json` selects another post. For matching publication dates, put the intended lead article first in `data/posts.json`.

## Appointment requests

Preview [the thank-you page](http://127.0.0.1:3000/thank-you/) without recording a lead. It stays out of navigation and the sitemaps and has a permanent `noindex` directive.

Use [the local success redirect](http://127.0.0.1:3000/thank-you/?submitted=1) to test URL cleanup. The page removes the query string and fragment before the tag loads. Local builds send nothing. Only a single `submitted=1` marker qualifies. Anyone with that link can trigger the signal, so it cannot verify a booking.

The main booking buttons and **Schedule Now** on [the consultation page](https://youreyesinfocus.com/consultation/) open the same [Monday appointment request form](https://wkf.ms/4oKvd98) in a new tab. Keep their links in `data/homepage.json` and `data/pages.json` in sync.

The intended success redirect is `https://youreyesinfocus.com/thank-you/?submitted=1`. Deploying the site does not change the redirect in Monday. Keep the marker off ad landing pages, booking buttons and ordinary links. Never append form responses or patient details.

On production, [the Google tag](./app/components/google-analytics.mjs) loads on the clean confirmation page. It activates reporting only after [consuming the marker](./app/thank-you/lead-event.mjs) and only if the browser supplies no referrer or just an origin. This keeps referrer paths and form data out of the linked Ads request. Direct visits and refreshes do not send a confirmation page view.

The original GA4 property creates the key event `appointment_scheduled` from a page view of the confirmation URL. This represents an appointment request. Avoid adding a second lead event or counting the same request twice in Ads. Verify the Monday redirect, the GA4 event and the Google Ads conversion action separately before relying on attribution.

## Google Analytics and Google Ads

The production site uses one Google tag. [app/layout.tsx](./app/layout.tsx) selects the GA4 measurement ID and [google-analytics.mjs](./app/components/google-analytics.mjs) controls when it loads.

| Identifier | Role |
| --- | --- |
| `G-L0GGETZXJT` | Original GA4 measurement ID installed on the site |
| `AW-18093585173` | Google Ads destination linked to the original tag in Google’s settings |
| `G-FSPXZBVE65` | Separate Firebase-linked stream, unused by this site |

The shared layout loads `gtag/js` once per page. One configuration call sends the automatic page view for each public page, including Contact, Patient Forms, Referring Physicians and Share Your Story. These pages contain no data entry fields. The [confirmation page](#appointment-requests) loads the same library but activates reporting only for qualifying redirects. Google manages the Ads link and event rules outside this repository.

The tag requires `SITE_ALLOW_INDEXING=true` at build time and the exact origin `https://youreyesinfocus.com` in the browser. It skips previews, missing pages, privacy opt-outs, data entry forms and embedded Monday forms. Linked Ads reads the browser URL and referrer independently. The site skips reporting if the referrer contains more than an origin or if URL cleanup fails.

When Back or Forward restores a cached document, Google's history tracking can send another page view with the raw URL. The site stops GA4 reporting for that restored document if it was a qualifying confirmation or the original or current URL contains a query or fragment. The original visit is still measured. The next full page load uses the normal rules and the same Analytics cookies.

Two legacy rules in the published tag create `ads_conversion_Contact_Us_1` and `ads_conversion_Contact_Us_2` on page views when `page_path` starts with `/contact`. That also matches the double-vision service page and its alias. For these URLs, the site supplies a relative `page_path` without the leading slash while keeping the full canonical `page_location` for GA4. Remove that override only after both rules have been retired and ordinary visits no longer trigger either event. These rules alone do not establish which events Google Ads uses for bidding.

After building, run `node --test scripts/analytics.test.mjs` with the same indexing setting as the build. It checks every exported HTML page, including aliases and unlisted pages, without sending traffic to Google. If a new form causes the coverage check to fail, review privacy before enabling tracking there.

Before changing tracking, review automatic detection of contact details and the conversion rules with the account owner. Keep patient details out of Analytics and Ads. After a tracking release, verify the original GA4 stream in Realtime and check Ads diagnostics. Never simulate a submission on the live site.

### Campaign links

Use public campaign labels such as `?utm_source=google&utm_medium=cpc&utm_campaign=scottsdale_search&utm_content=text-ad`. Never put names, contact details, patient identifiers, symptoms, form answers or individual search queries in a campaign link. The initial request reaches Hosting before any browser code runs.

The [landing page filter](./app/components/campaign-attribution.mjs) keeps supported UTM labels and Google click IDs. It removes other query fields, repeated keys and unrecognized fragments from the address before loading the tag. Links to existing sections still work. GA4 receives the canonical page address with the filtered campaign query. The site does not copy these parameters to other pages, booking forms or the confirmation.

- Use the public terms in `campaignWords` for UTM values. Unknown words, numeric-only labels and unrestricted text are dropped. Test new naming conventions with synthetic links in [the analytics tests](./scripts/analytics.test.mjs) before launching campaigns.
- Let Google auto-tag links. The filter checks the format of `gclid`, `gbraid`, `wbraid` and `dclid` and preserves case. It cannot prove who issued a value. Ads data redaction stays on except for a landing page with a validated click ID.
- Advertising cookies, advertising user data, enhanced conversions and ad personalization remain disabled. This limits attribution across visits. A landing page request alone does not verify that Ads credited a particular conversion.

## Verify the static export

```sh
npm run typecheck
npm run build
npm test
```

Tests read the latest build in `out/`. Local builds default to `noindex, nofollow` with production canonicals. The [sitemap index](https://youreyesinfocus.com/sitemap_index.xml) lists the post, page, portfolio and category sitemaps.

## Release to production

1. Show Josh the local preview. After approval, [push the reviewed changes to GitHub](./AGENTS.md#github) and verify the commit SHA on `main`.
2. With approval to publish, follow the [Firebase Hosting release checklist](./AGENTS.md#firebase-hosting-releases). Build from a clean checkout of the exact pushed commit with `SITE_ALLOW_INDEXING=true` for both the build and tests.
3. Deploy only Hosting target `website`. [The Firebase project settings](./.firebaserc) map it to project and site `youreyesinfocus-com`. [firebase.json](./firebase.json) serves the static export from `out/`.
4. Verify the changed pages on [the production domain](https://youreyesinfocus.com/) and [Firebase Hosting](https://youreyesinfocus-com.web.app/). Check assets, search metadata and sitemaps. Report the live URLs and GitHub commit.
