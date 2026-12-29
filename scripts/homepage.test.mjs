import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const [homepage, imageOverrides, posts] = await Promise.all([
  readFile(new URL("../data/homepage.json", import.meta.url), "utf8").then(
    JSON.parse,
  ),
  readFile(new URL("../data/blog.json", import.meta.url), "utf8").then(
    JSON.parse,
  ),
  readFile(new URL("../data/posts.json", import.meta.url), "utf8").then(
    JSON.parse,
  ),
]);
const pool = JSON.parse(await readFile(new URL("../data/homepage-testimonials.json", import.meta.url), "utf8"));

test("homepage testimonials have three distinct pools with at least two stories each", () => {
  assert.deepEqual(Object.keys(pool).sort(), ["kramerOldroyd", "morrison", "staff"]);
  const stories = Object.values(pool).flat();
  for (const group of Object.values(pool)) assert.ok(group.length >= 2);
  for (const field of ["name", "quote"]) {
    const values = stories.map(story => story[field].trim());
    assert.ok(values.every(Boolean));
    assert.equal(new Set(values).size, stories.length);
  }
});

const bookingUrl = "https://wkf.ms/4oKvd98";
const canonicalUrl = "https://youreyesinfocus.com/";

function escapeHtml(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("'", "&#x27;")
    .replaceAll('"', "&quot;");
}

test("homepage booking and the live supplies destinations are consistent", () => {
  const { navigation, booking, hero, footer } = homepage;
  assert.equal(navigation.booking.href, bookingUrl);
  assert.equal(booking.link.href, bookingUrl);

  const headerSupplies = navigation.groups
    .flatMap((group) => group.links)
    .find((link) => link.label === "Order Supplies");
  const heroSupplies = hero.links.find(
    (link) => link.label === "Order Supplies",
  );
  const footerSupplies = footer.groups
    .flatMap((group) => group.links)
    .find((link) => link.label === "Order Supplies");
  assert.equal(headerSupplies.href, `${canonicalUrl}order-supplies/`);
  assert.equal(heroSupplies.href, headerSupplies.href);
  assert.equal(footerSupplies.href, headerSupplies.href);
});

test("homepage and consultation booking buttons open the same form in a new tab", async () => {
  for (const file of ["index.html", "consultation/index.html"]) {
    const html = await readFile(new URL(`../out/${file}`, import.meta.url), "utf8");
    const links = [...html.matchAll(/<a\b([^>]*)>\s*(Book a Consultation|Book Appointment|Schedule Now)\s*</g)];
    assert.equal(links.length, 3, file);
    if (file === "consultation/index.html") {
      assert.ok(links.some(([, , label]) => label === "Schedule Now"));
    }
    for (const [, attributes, label] of links) {
      assert.ok(attributes.includes(`href="${bookingUrl}"`), `${file} ${label}`);
      assert.match(attributes, /target="_blank"/, label);
      assert.match(attributes, /rel="[^"]*\bnoopener\b/, label);
    }
  }
});

const postsByPath = new Map(posts.map((post) => [post.path, post]));
const recentPosts = posts
  .toSorted((left, right) => Date.parse(right.publishedAt) - Date.parse(left.publishedAt))
  .slice(0, 5);

test("homepage post image overrides reference distinct local posts and photos", async () => {
  assert.equal(
    new Set(imageOverrides.map((post) => post.path)).size,
    imageOverrides.length,
  );
  await Promise.all(
    imageOverrides.map(async ({ path, image }) => {
      assert.ok(postsByPath.has(path), path);
      assert.ok(image.alt.length > 0, path);
      await access(new URL(`../public${image.src}`, import.meta.url));
      await access(new URL(`../public${image.mediumSrc}`, import.meta.url));
    }),
  );
});

test("the production export includes the full homepage and search metadata", async () => {
  const html = await readFile(
    new URL("../out/index.html", import.meta.url),
    "utf8",
  );
  const body = html.slice(html.indexOf("<body"), html.indexOf("</body>"));
  const expectedCopy = [
    homepage.hero.title,
    homepage.featured.intro,
    ...homepage.featured.items.flatMap(({ title, description }) => [
      title,
      description,
    ]),
    homepage.approach.description,
    homepage.fullServices.description,
    ...Object.values(pool).flatMap(group => group.slice(0, 2).map(({ quote }) => quote)),
    ...recentPosts.map(({ title }) => title),
    homepage.booking.title,
  ];

  const cards = [...body.matchAll(/<article class="post">([\s\S]*?)<\/article>/g)];
  assert.deepEqual(
    cards.map(([, card]) => card.match(/<h3><a href="([^"]+)"/)?.[1]),
    recentPosts.map(({ path }) => path),
  );
  for (const [index, [, card]] of cards.entries()) {
    const post = recentPosts[index];
    const image = imageOverrides.find(({ path }) => path === post.path)?.image ?? post.featuredImage;
    if (image) assert.ok(card.includes(`src="${image.src}"`), post.path);
  }

  assert.equal([...body.matchAll(/<h1\b/g)].length, 1);
  for (const copy of expectedCopy)
    assert.ok(body.includes(escapeHtml(copy)), copy);
  assert.ok(html.includes(`<link rel="canonical" href="${canonicalUrl}"`));
  const robots =
    process.env.SITE_ALLOW_INDEXING === "true"
      ? "index, follow"
      : "noindex, nofollow";
  assert.ok(html.includes(`<meta name="robots" content="${robots}"`));
  assert.ok(html.includes('<meta name="description" content="'));
  assert.ok(html.includes('<meta property="og:image" content="'));
  assert.ok(html.includes('<script type="application/ld+json">'));
});
