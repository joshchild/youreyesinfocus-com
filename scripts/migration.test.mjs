import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { parseHTML } from "linkedom";

const readData = (filename) =>
  readFile(new URL(`../data/${filename}.json`, import.meta.url), "utf8").then(
    JSON.parse,
  );
const [inventory, posts, pages, aliases] = await Promise.all([
  readData("source-routes"),
  readData("posts"),
  readData("pages"),
  readData("legacy-aliases"),
]);
const root = fileURLToPath(new URL("../", import.meta.url));
const origin = "https://youreyesinfocus.com";
const unlistedPath = "/share-your-story/";
const indexingEnabled = process.env.SITE_ALLOW_INDEXING === "true";
const exportedPage = (path) =>
  readFile(
    resolve(root, "out", `.${decodeURIComponent(path)}`, "index.html"),
    "utf8",
  );
const canonical = (html) =>
  html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
const locationUrls = (xml) =>
  [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);

test("all source sitemap URLs have a static page with a canonical and exactly one H1", async () => {
  const source = [
    ...new Set([
      ...inventory.page,
      ...inventory.portfolio,
      ...inventory.post,
      ...inventory.category,
    ]),
  ];
  await Promise.all(
    source.map(async (path) => {
      const html = await exportedPage(path);
      assert.doesNotMatch(html, /<a\b[^>]*href="[^"]*\/share-your-story\/?"/, path);
      assert.equal(canonical(html), `${origin}${path}`, path);
      assert.equal([...html.matchAll(/<h1\b/g)].length, 1, path);
      const expectedRobots = indexingEnabled
        ? path === unlistedPath ? "noindex, follow" : "index, follow"
        : "noindex, nofollow";
      assert.ok(
        html.includes(`name="robots" content="${expectedRobots}"`),
        path,
      );
    }),
  );
});

test("all public archives and preservation aliases are usable", async () => {
  await Promise.all(
    inventory.archive.map(async (path) => {
      assert.match(await exportedPage(path), /<h1\b/, path);
    }),
  );
  await Promise.all(
    Object.entries(aliases).map(async ([alias, target]) => {
      const html = await exportedPage(alias);
      assert.equal(canonical(html), `${origin}${target}`, alias);
      assert.match(html, /<h1\b/, alias);
    }),
  );
  assert.match(await exportedPage("/blog/page/2/"), /class="listing-card"/);
  assert.match(
    await exportedPage("/author/eyecandi/page/14/"),
    /class="listing-card"/,
  );
});

test("the blog promotes one post without repeating it across the archive", async () => {
  const { blogFeatured } = await readData("archives");
  const latest = posts.toSorted(
    (left, right) => Date.parse(right.publishedAt) - Date.parse(left.publishedAt),
  )[0];
  const featured =
    posts.find((post) => post.path === blogFeatured.pinnedPath) ?? latest;
  const firstPage = await exportedPage("/blog/");
  const featuredHref = firstPage.match(
    /id="featured-story-title"><a href="([^"]+)"/,
  )?.[1];
  assert.equal(featuredHref, featured.externalPublication?.href || featured.path);

  const lastPage = Math.max(
    1,
    ...[...firstPage.matchAll(/href="\/blog\/page\/(\d+)\/"/g)].map(
      ([, number]) => Number(number),
    ),
  );
  const listingHrefs = [];
  for (let number = 1; number <= lastPage; number += 1) {
    const html =
      number === 1 ? firstPage : await exportedPage(`/blog/page/${number}/`);
    if (number !== 1) assert.ok(!html.includes('id="featured-story-title"'));
    const cards = html.matchAll(
      /<article class="listing-card">[\s\S]*?<h2><a href="([^"]+)"/g,
    );
    listingHrefs.push(...[...cards].map((card) => card[1]));
  }
  assert.equal(listingHrefs.length, posts.length - 1);
  assert.ok(!listingHrefs.includes(featuredHref));
});

test("the exported XML sitemap structure retains its original URLs", async () => {
  const robots = await readFile(resolve(root, "out/robots.txt"), "utf8");
  assert.match(robots, /^Allow:\s*\/$/m);
  const sitemapDirective = robots.match(/^Sitemap:\s*(\S+)$/m)?.[1];
  assert.equal(
    sitemapDirective,
    indexingEnabled ? `${origin}/sitemap_index.xml` : undefined,
  );
  const index = await readFile(resolve(root, "out/sitemap_index.xml"), "utf8");
  assert.deepEqual(
    locationUrls(index).sort(),
    Object.keys(inventory)
      .filter((key) => key !== "archive")
      .map((key) => `${origin}/${key}-sitemap.xml`)
      .sort(),
  );
  await Promise.all(
    ["post", "page", "portfolio", "category"].map(async (kind) => {
      const sitemap = await readFile(
        resolve(root, `out/${kind}-sitemap.xml`),
        "utf8",
      );
      const urls = new Set(locationUrls(sitemap));
      for (const path of inventory[kind])
        assert.equal(urls.has(`${origin}${path}`), path !== unlistedPath, `${kind} ${path}`);
    }),
  );
});

test("the JSON corpus preserves source routes and references available local media", async () => {
  assert.equal(new Set(posts.map((post) => post.path)).size, posts.length);
  const byPath = new Map(posts.map((post) => [post.path, post]));
  for (const path of inventory.post) {
    const post = byPath.get(path);
    assert.ok(post, path);
    assert.equal(post.canonical, `${origin}${path}`);
    assert.ok(
      post.title &&
        post.publishedAt &&
        (post.bodyHtml || post.externalPublication),
      path,
    );
  }

  const localMedia = new Set();
  for (const item of [...pages, ...posts]) {
    const image = item.image ?? item.featuredImage;
    if (image) localMedia.add(image.src);
    for (const match of `${item.heroHtml ?? ""}${item.bodyHtml}`.matchAll(
      /\b(?:src|poster)=["'](\/(?:images|media)\/[^"']+)["']/g,
    ))
      localMedia.add(match[1]);
  }
  await Promise.all(
    [...localMedia].map((path) => {
      assert.match(path, /^\/(images|media)\//);
      return access(resolve(root, "out", `.${decodeURIComponent(path)}`));
    }),
  );
});

test("Scottsdale lens pages have local next steps and consistent search metadata", async () => {
  const sitemap = locationUrls(await readFile(resolve(root, "out/page-sitemap.xml"), "utf8"));
  const { booking } = await readData("homepage");
  const paths = {
    "/keratoconus/": ["/scleral-contact-lenses/", "/consultation/", "/out-of-town-patients/"],
    "/scleral-contact-lenses/": ["/keratoconus/", "/consultation/"],
    "/consultation/": ["/financing-payment-options/#insurance", "/post/prepare-first-contact-lens-consultation/"],
  };
  for (const [path, destinations] of Object.entries(paths)) {
    const { document } = parseHTML(await exportedPage(path));
    const page = pages.find((entry) => entry.path === path);
    const article = document.querySelector("main article");
    assert.equal(article.querySelectorAll("h1").length, 1, path);
    assert.equal(article.querySelector("h1").textContent, page.title);
    assert.equal(document.title, page.seoTitle);
    assert.equal(document.querySelector('meta[name="description"]').content, page.description);
    assert.equal(document.querySelector('link[rel="canonical"]').href, origin + path);
    assert.equal(sitemap.filter((url) => url === origin + path).length, 1);
    const schema = JSON.parse(document.querySelector('main script[type="application/ld+json"]').textContent);
    assert.equal(schema.url, origin + path);
    assert.equal(schema.publisher["@id"], origin + "/#practice");
    for (const dest of destinations) {
      assert.ok(article.querySelector(`a[href="${dest}"]`), `${path} to ${dest}`);
    }
    const button = article.querySelector('a[target="_blank"][href^="https://wkf.ms/"], a[target="_blank"][href^="https://forms.monday.com/"]');
    assert.ok(button, path);
    if (path !== "/scleral-contact-lenses/") assert.equal(button.href, booking.link.href);
  }
});

test("article links to keratoconus stay local, including in previews", async () => {
  const linked = posts.filter((post) => post.bodyHtml.includes('href="/keratoconus/"'));
  assert.ok(linked.length >= 8);
  for (const post of posts) {
    assert.doesNotMatch(post.bodyHtml, /href="https?:\/\/(?:www\.)?youreyesinfocus\.com\/keratoconus\/?"/, post.path);
  }
  for (const post of linked) {
    const { document } = parseHTML(await exportedPage(post.path));
    const links = document.querySelectorAll('article a[href="/keratoconus/"]');
    assert.equal(links.length, post.bodyHtml.match(/href="\/keratoconus\/"/g).length, post.path);
  }
});

test("the visitor guide exports all destinations, local photos and credits before filtering", async () => {
  const { places, coverCredit } = await readData("scottsdale-guide");
  const html = (await exportedPage("/out-of-town-patients/")).split("</main>")[0];
  assert.ok(html.includes('id="page-content"'));
  assert.ok(html.includes(`href="${coverCredit.source}"`));
  for (const { title, image, href, credit } of places) {
    assert.ok(html.includes(`src="${image}"`), title);
    assert.ok(html.includes(`href="${href}"`), title);
    assert.ok(html.includes(`href="${credit.source}"`), title);
    await access(resolve(root, "out", `.${image}`));
  }
  const mobile = html.match(/<source [^>]*srcSet="(\/images\/scottsdale\/[^"]+)"/)?.[1];
  assert.ok(mobile);
  await access(resolve(root, "out", `.${mobile}`));
});

test("split photos share a frame and aliases preserve the canonical outline color", async () => {
  const banners = ["/complete-list-of-services/", "/out-of-town-patients/"];
  const tones = new Map();
  for (const { path, image } of pages) {
    const html = await exportedPage(path);
    const frames = [...html.matchAll(/<div class="photo-frame[^"]*" data-tone="([^"]+)"/g)];
    assert.equal(frames.length, image && !banners.includes(path) ? 1 : 0, path);
    if (frames.length) tones.set(path, frames[0][1]);
  }
  assert.deepEqual(new Set(tones.values()), new Set(["sage", "clay", "rose", "blue"]));
  for (const [alias, target] of Object.entries(aliases)) {
    if (tones.has(target)) {
      assert.ok((await exportedPage(alias)).includes(`data-tone="${tones.get(target)}"`), alias);
    }
  }
  for (const path of ["/", "/thank-you/"]) {
    assert.match(await exportedPage(path), /class="photo-frame\b/, path);
  }
});

test("content and homepage card icons use local decorative line art", async () => {
  const { featured } = await readData("homepage");
  const counts = new Map([["/", featured.items.length]]);
  for (const { path, bodyHtml } of pages) {
    const count = (bodyHtml.match(/\bmigrated-icon\b/g) ?? []).length;
    if (count) counts.set(path, count);
  }
  for (const [path, count] of counts) {
    const icons = (await exportedPage(path)).match(/<img\b[^>]*\bicon-wash\b[^>]*>/g) ?? [];
    assert.equal(icons.length, count, path);
    for (const tag of icons) {
      assert.match(tag, /alt=""/, path);
      const src = tag.match(/src="(\/images\/icons\/[a-z-]+\.svg)"/)?.[1];
      assert.ok(src, path);
      await access(resolve(root, "out", `.${src}`));
    }
  }
});

test("the financing page exports each plan once and keeps payment details accessible", async () => {
  const info = await readData("financing");
  const html = (await exportedPage("/financing-payment-options/")).split("</main>")[0];
  const content = html.split('id="page-content"')[1];
  assert.ok(content);
  for (const id of ["methods", "insurance", "financing", "questions"]) {
    assert.ok(content.includes(`href="#${id}"`) && content.includes(`id="${id}"`), id);
  }
  for (const plan of [info.careCredit, info.cherry]) {
    assert.equal(content.split(`href="${plan.url}"`).length - 1, 1);
  }
  const text = content.replaceAll("&amp;", "&");
  for (const method of info.methods) assert.ok(text.includes(method.title));
  for (const faq of info.faqs) assert.ok(text.includes(`<summary>${faq.question}</summary>`));
  assert.ok(text.includes(info.cherry.terms));
  assert.ok(text.includes(`href="mailto:${info.email}"`));
  assert.match(text, /href="tel:\d+"/);
});

test("the remaining interior cascades retain both layers in the static export", async () => {
  const cascades =
    /<div class="migrated-cascade(?: migrated-cascade-mirrored)?">\s*<img [^>]*class="migrated-cascade-decoration"[^>]*>\s*<img [^>]*class="migrated-cascade-photo"[^>]*>\s*<\/div>/g;
  let count = 0;
  for (const { path, bodyHtml } of pages) {
    const expected = [...bodyHtml.matchAll(cascades)].length;
    if (!expected) continue;
    const rendered = await exportedPage(path);
    assert.equal([...rendered.matchAll(cascades)].length, expected, path);
    count += expected;
  }
  assert.equal(count, 20);
});

test("the scleral lens diagram replaces the old comparison graphic and exposes four facts", async () => {
  const html = await exportedPage("/scleral-contact-lenses/");
  const { document } = parseHTML(html);
  const lens = await readData("scleral-lens");
  assert.doesNotMatch(html, /yeifartboard-90-b5665a78fe/);
  const section = document.getElementById("lens-title").closest("section");
  assert.equal(section.querySelector("a").getAttribute("href"), lens.href);
  assert.equal(section.querySelector("img").getAttribute("src"), "/images/scleral-lens.webp");
  const buttons = section.querySelectorAll("button[aria-controls]");
  assert.equal(buttons.length, 4);
  buttons.forEach((button, index) => {
    assert.equal(button.getAttribute("aria-label"), lens.facts[index].title);
    const fact = document.getElementById(button.getAttribute("aria-controls"));
    assert.ok(fact.textContent.includes(lens.facts[index].text));
  });
});

test("each doctor profile renders its portrait once and links to the full biography", async () => {
  for (const path of ["/dr-caitlin-morrison/", "/dr-kaci-kramer-oldroyd/"]) {
    const page = pages.find((entry) => entry.path === path);
    assert.ok(page?.image && page.profile, path);
    const html = await exportedPage(path);
    const portraits = [...html.matchAll(/<img [^>]*src="([^"]+)"/g)].filter(
      ([, src]) => src === page.image.src,
    );
    assert.equal(portraits.length, 1, path);
    assert.ok(html.includes("<h1>" + page.profile.name + "</h1>"), path);
    assert.ok(html.includes('href="#biography"'), path);
    assert.ok(html.includes('id="biography"'), path);
  }
});
