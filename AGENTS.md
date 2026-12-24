# Your Eyes In Focus

This repository is the source for [youreyesinfocus.com](https://youreyesinfocus.com/). Next.js exports static files to `out/` for Firebase Hosting. Edit pages and posts here. WordPress is retired. The shared branch is [GitHub main](https://github.com/joshchild/youreyesinfocus-com/tree/main).

Run commands from the repository root, where `package.json` and `firebase.json` live. See the [README](./README.md#update-content) for the content files and page components.

## Local development and review

1. Check `git status -sb` for existing work. Open the local preview and inspect the affected routes before editing. Reuse the running preview or follow [Run locally](./README.md#run-locally).
2. Preserve the client's wording and existing public URLs unless Josh asks to change them. Keep content in `data/`, components in `app/` and local media in `public/`. Treat `out/` and `.next/` as generated files.
3. Run the checks below. Review the affected pages in the browser at mobile and desktop widths. Verify the relevant layout, links, keyboard controls, assets, and search metadata.
4. Show Josh the finished local preview and list the affected routes. Wait for approval before pushing. Stage only the approved changes, review `git diff --cached` and run `git diff --cached --check`. Leave unrelated work untouched.

```sh
npm run typecheck
npm run build
npm test
```

Run the build before the tests. They read the exported files in `out/`. Leave `SITE_ALLOW_INDEXING` unset or false for local review.

## GitHub

Commit the approved changes on `main`. Run `git push origin main`, then compare `git rev-parse HEAD` with the commit returned by `git ls-remote origin refs/heads/main`. Record the matching SHA for the release. Pushing to GitHub does not deploy to Firebase. Keep deployment credentials and publishing steps out of automatic workflows.

## Blog posts

1. Prepare requested posts as local drafts in `data/posts.json`. Every record is included in the next build, even with a future date or `noindex`. There is no scheduling or draft flag. Check for unapproved posts before any push or release.
2. Preserve the supplied title and article wording verbatim. Use the title as the single H1 and format the article with headings, paragraphs, and lists. Keep planning notes, keywords, suggested links, and questions outside the article. Flag possible corrections for Josh and edit wording only when requested.
3. Use the proposed slug in `/post/<slug>/`, a matching production canonical, the supplied SEO title and meta description, and a short excerpt from the supplied copy. Follow the existing InFocus byline and Blog category unless directed otherwise. Use the supplied date or confirm the proposed date at review.
4. Link relevant words in the copy to verified destinations. Check the phone and appointment links. Include a relevant featured image in `public/images/` with accurate dimensions and descriptive alt text. Use supplied or approved media when available and identify generated images during review.
5. The homepage shows the five newest posts. The blog features the newest unless a post is pinned. Put the intended lead article first when dates match. Leave the historical URL inventory in `data/source-routes.json` unchanged.
6. Check both screen sizes, the article text against the source, links, images, search metadata, homepage, blog, category and author archives, and post sitemap. Send Josh the local post and listing links. Wait for his approval before pushing or publishing. After release, verify those pages and media on the live domain.
7. Once the posts are live and verified, include one email draft for Dr. Morrison in the final reply. Put the subject and body in a single plain-text code block so Josh can copy them without formatting. List each post’s title and full live URL on separate lines. Briefly describe any edits to the supplied posts and ask if they look right to her. Sign the email as Josh and leave it for him to send.

## Firebase Hosting releases

Use Firebase project ID `youreyesinfocus-com` and Hosting site `youreyesinfocus-com`. The `website` deploy target in `.firebaserc` maps to that site. Use a Firebase CLI session with access to the project. If the session has expired, sign in again with `firebase login --reauth`. Verify the project and site before deploying.

1. Obtain Josh's explicit approval for the specific version to release. Use the verified [GitHub commit](#github). If Josh approved both the push and the release together, proceed in that order.
2. Use a clean checkout of that exact pushed commit. Confirm `git rev-parse HEAD` matches the approved SHA and `git status --porcelain` is empty. Verify the Firebase site, then build and test with indexing enabled in that checkout.

```sh
firebase hosting:sites:list --project youreyesinfocus-com
npm ci
npm run typecheck
SITE_ALLOW_INDEXING=true npm run build
SITE_ALLOW_INDEXING=true npm test
```

3. Check the export in `out/`. The homepage should have `index, follow` and a canonical of `https://youreyesinfocus.com/`. Verify that `/thank-you/` and `/share-your-story/` have `noindex` and stay out of the XML sitemaps.
4. Deploy Hosting from the same checkout. The message records the commit SHA in Firebase.

```sh
firebase deploy --only hosting:website --project youreyesinfocus-com \
  --message "Git commit $(git rev-parse HEAD)"
```

5. Verify the changed URLs on the production domain and [Firebase Hosting](https://youreyesinfocus-com.web.app/). Check representative routes, the custom 404 response, assets, robots directives, sitemaps, and canonicals. Report the deployed URL and commit SHA.

## Forms and tracking

For `/thank-you/`, see the [appointment request instructions](./README.md#appointment-requests). Test the marked redirect locally. Use the clean URL for live review to avoid triggering a lead.

Use the [shared Google tag and its linked Ads destination](./README.md#google-analytics-and-google-ads) for all public pages. Preserve privacy opt-outs, data entry and preview exclusions, and the safeguards against counting ordinary visits as leads. Keep patient data out of URLs, Analytics and Ads. The analytics tests check every exported page after the build.

Get separate explicit authorization before changing DNS, connecting a custom domain, or changing external form or analytics account settings. Keep passwords, tokens, and service-account keys out of source files, commits, build output, and logs.
