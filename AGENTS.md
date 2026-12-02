# Your Eyes In Focus

This repository contains the Next.js redesign. GitHub is [`joshchild/youreyesinfocus-com`](https://github.com/joshchild/youreyesinfocus-com) and the shared branch is `main`. The production canonical domain is [youreyesinfocus.com](https://youreyesinfocus.com/).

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

## Firebase Hosting releases

Use Firebase project ID `youreyesinfocus-com` and Hosting site `youreyesinfocus-com`. The `website` deploy target in `.firebaserc` maps to that site. Verify the project and site with `firebase hosting:sites:list --project youreyesinfocus-com` before deploying.

1. Obtain Josh's explicit approval for the specific version to release. Record the approved Git commit SHA from `main`.
2. Build from a clean checkout of that exact pushed commit. Run `npm ci`, then the checks above. Confirm the export in `out/` came from that checkout.
3. Deploy that export using the command below from the release checkout. The message records its commit SHA in Firebase Hosting.
4. Verify the deployed URL, representative routes, the custom 404 response, assets, expected robots directives, and canonicals. Report the deployed URL and commit SHA.

```sh
firebase deploy --only hosting:website --project youreyesinfocus-com \
  --message "Git commit $(git rev-parse HEAD)"
```

## Indexing and production cutover

Use `SITE_ALLOW_INDEXING=false` for the Firebase release build and tests before the approved domain cutover. Verify that rendered pages include `noindex, nofollow` and retain canonicals on `https://youreyesinfocus.com/`. Firebase sends an `X-Robots-Tag` header on the pre-cutover release, including on media. The preview robots file allows crawlers to read the directives and omits a sitemap declaration.

Enable indexing only for a domain cutover that Josh explicitly approves. Include removal of the pre-cutover `X-Robots-Tag` rule from `firebase.json` in the reviewed cutover commit. Build and test that approved commit with the indexing setting below.

```sh
SITE_ALLOW_INDEXING=true npm run build
SITE_ALLOW_INDEXING=true npm test
```

Before release, verify that intended indexable pages use `index, follow`, deliberately excluded pages still use `noindex`, and the production canonicals and sitemap URLs point to `https://youreyesinfocus.com/`. Confirm the same signals on the production domain after cutover.

Get separate explicit authorization before changing DNS, connecting a custom domain, or editing the live WordPress site. Keep passwords, tokens, and service-account keys out of source files, commits, build output, and logs.
