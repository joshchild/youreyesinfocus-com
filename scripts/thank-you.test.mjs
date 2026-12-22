import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { queueLead } from "../app/thank-you/lead-event.mjs";

const preview = "http://127.0.0.1:3000/thank-you/";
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

test("plain visits and campaign parameters alone never queue a lead", () => {
  for (const query of ["", "?utm_medium=cpc", "?submitted=0", "?submitted=11"]) {
    const browser = { location: new URL(preview + query) };
    queueLead(browser);
    assert.equal(browser.dataLayer, undefined);
  }
});

test("a success redirect queues one event without forwarding any form fields", () => {
  const location = new URL(preview + "?submitted=1&extra=ignored");
  const browser = {
    location,
    history: {
      state: { page: 1 },
      replaceState(state, title, path) {
        assert.equal(state, this.state);
        location.href = new URL(path, location).href;
      },
    },
    dataLayer: [{ event: "existing" }],
  };
  queueLead(browser);
  assert.equal(location.href, preview);
  queueLead(browser);
  assert.deepEqual(browser.dataLayer, [{ event: "existing" }, { event: "generate_lead" }]);
  const refreshed = { location: new URL(location) };
  queueLead(refreshed);
  assert.equal(refreshed.dataLayer, undefined);
});
