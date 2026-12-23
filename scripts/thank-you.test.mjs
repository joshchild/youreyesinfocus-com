import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const exported = (name) => readFile(new URL(`../out/${name}`, import.meta.url), "utf8");

test("the confirmation is unlisted and excluded from indexing in every build", async () => {
  const html = await exported("thank-you/index.html");
  assert.match(html, /<h1>Thank you!<\/h1>/);
  assert.match(html, /name="robots" content="noindex, nofollow"/);
  assert.ok(html.includes('rel="canonical" href="https://youreyesinfocus.com/thank-you/"'));
  assert.match(html, /href="tel:4804204243"/);
  assert.match(html, /href="sms:4804204243"/);
  assert.doesNotMatch(html, /<a [^>]*href="https:\/\/(wkf\.ms|forms\.monday\.com)\//);
  const home = await exported("index.html");
  assert.match(home, /<a [^>]*href="https:\/\/wkf\.ms\//);
  assert.doesNotMatch(home, /href="[^"]*\/thank-you\/?"/);
  for (const kind of ["page", "post", "category", "portfolio"]) {
    assert.doesNotMatch(await exported(`${kind}-sitemap.xml`), /\/thank-you\//);
  }
});
