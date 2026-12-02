import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const [homepage, highlights, posts] = await Promise.all([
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

const postsByPath = new Map(posts.map((post) => [post.path, post]));

test("homepage post cards reference distinct local posts and photos", async () => {
  assert.equal(
    new Set(highlights.map((post) => post.path)).size,
    highlights.length,
  );
  await Promise.all(
    highlights.map(async ({ path, image }) => {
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
    ...homepage.testimonials.items.map(({ quote }) => quote),
    ...highlights.map(({ path }) => postsByPath.get(path).title),
    homepage.booking.title,
  ];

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
