# Your Eyes In Focus

This repository contains the live Next.js site. GitHub is [`joshchild/youreyesinfocus-com`](https://github.com/joshchild/youreyesinfocus-com) and the shared branch is `main`. The production canonical domain is [youreyesinfocus.com](https://youreyesinfocus.com/).

## Local development and review

1. Open the local preview first and inspect the affected routes before editing. Start it with `npm run dev` and use the URL printed by Next.js. Install the locked dependencies with `npm ci` when needed.
2. Make the requested changes in this checkout. Preserve the client's wording and existing public URLs unless Josh asks to change them. Keep migration data in `data/` and local media in `public/`.
3. Run the checks below. Review the affected pages in the browser at mobile and desktop widths. Verify the relevant layout, links, keyboard controls, assets, and search metadata.
4. Show Josh the finished local preview and list the affected routes. After review, push the reviewed version to `main` in the GitHub repository above. Verify the pushed commit SHA and record it for any release.

```sh
npm run typecheck
npm run build
npm test
```

The static export is generated in `out/`. GitHub Actions may build and test the site. Keep publishing steps and Firebase deployment credentials out of automatic workflows.

## Blog posts

1. Prepare requested posts as local drafts in `data/posts.json`. Every record is included in the next build. There is no separate draft flag. Check for unapproved posts before any push or release.
2. Preserve the supplied title and article wording verbatim. Use the title as the single H1 and format the article with headings, paragraphs, and lists. Keep planning notes, keywords, suggested links, and questions outside the article. Flag possible corrections for Josh and edit wording only when requested.
3. Use the proposed slug in `/post/<slug>/`, a matching production canonical, the supplied SEO title and meta description, and a short excerpt from the supplied copy. Follow the existing InFocus byline and Blog category unless directed otherwise. Use the supplied date or confirm the proposed date at review.
4. Link relevant words in the copy to verified destinations. Check the phone and appointment links. Include a relevant featured image in `public/images/` with accurate dimensions and descriptive alt text. Use supplied or approved media when available and identify generated images during review.
5. The homepage shows the five newest posts. The blog features the newest unless a post is pinned. Put the intended lead article first when dates match. Leave the WordPress migration inventory in `data/source-routes.json` unchanged.
6. Check both screen sizes, the article text against the source, links, images, search metadata, homepage, blog, category and author archives, and post sitemap. Send Josh the local post and listing links. Wait for his approval before pushing or publishing. After release, verify those pages and media on the live domain.

## Firebase Hosting releases

Use Firebase project ID `youreyesinfocus-com` and Hosting site `youreyesinfocus-com`. The `website` deploy target in `.firebaserc` maps to that site. Use a Firebase CLI session with access to the project. If the session has expired, sign in again with `firebase login --reauth`. Verify the project and site before deploying.

1. Obtain Josh's explicit approval for the specific version to release. Record the approved Git commit SHA from `main`.
2. Build from a clean checkout of that exact pushed commit. The production domain is live and indexable. Set `SITE_ALLOW_INDEXING=true` for both the production build and its tests. The default local build excludes all pages from search.
3. Confirm the target is `youreyesinfocus-com` and the export in `out/` came from that checkout. Check that the homepage has `index, follow` and a production canonical. Keep `/thank-you/` and `/share-your-story/` excluded from indexing and the XML sitemaps.

```sh
firebase hosting:sites:list --project youreyesinfocus-com
npm ci
npm run typecheck
SITE_ALLOW_INDEXING=true npm run build
SITE_ALLOW_INDEXING=true npm test
```

4. Deploy Hosting from the same checkout. The message records the commit SHA in Firebase.

```sh
firebase deploy --only hosting:website --project youreyesinfocus-com \
  --message "Git commit $(git rev-parse HEAD)"
```

5. Verify the changed URLs on the production domain and [Firebase Hosting](https://youreyesinfocus-com.web.app/). Check representative routes, the custom 404 response, assets, robots directives, sitemaps, and canonicals. Report the deployed URL and commit SHA.

For `/thank-you/`, see the [appointment request instructions](./README.md#appointment-requests). Test the marked redirect locally. Use the clean URL for live review to avoid triggering a lead. Treat changes to the external forms and analytics accounts separately.

Get separate explicit authorization before changing DNS, connecting a custom domain, or editing the live WordPress site. Keep passwords, tokens, and service-account keys out of source files, commits, build output, and logs.
