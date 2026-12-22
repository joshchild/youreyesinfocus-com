import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { installAnalytics } from "../app/components/google-analytics.mjs";

const site = "https://youreyesinfocus.com/";
const id = "G-TEST";

function visit(path) {
  const scripts = [];
  const location = new URL(path, site);
  const browser = {
    location,
    navigator: {},
    document: {
      referrer: "https://www.google.com/search?q=private",
      querySelector(selector) {
        if (selector === 'link[rel="canonical"]') {
          return { href: new URL(location.pathname, site).href };
        }
        return scripts[0];
      },
      createElement: () => ({}),
      head: { appendChild: (script) => scripts.push(script) },
    },
  };
  return { browser, scripts, install: () => installAnalytics(browser, site, id) };
}

test("the production export includes the In Focus stream exactly once", async () => {
  for (const file of ["index.html", "blog/index.html", "contact/index.html"]) {
    const html = await readFile(new URL(`../out/${file}`, import.meta.url), "utf8");
    const ids = html.match(/\bG-[A-Z0-9]{10}\b/g) ?? [];
    assert.deepEqual(ids, process.env.SITE_ALLOW_INDEXING === "true" ? ["G-FSPXZBVE65"] : []);
  }
});

test("public documents initialize one Google tag without manual page views", () => {
  for (const path of ["/", "/contact/", "/blog/", "/post/contact-lens-case-hygiene/"]) {
    const { browser, scripts, install } = visit(path + "?extra=private#details");
    const existing = { event: "existing" };
    browser.dataLayer = [existing];
    install();
    install();
    assert.equal(scripts.length, 1);
    assert.equal(scripts[0].src, "https://www.googletagmanager.com/gtm.js?id=" + id);
    assert.equal(scripts[0].referrerPolicy, "no-referrer");
    assert.equal(browser.dataLayer.length, 3);
    assert.equal(browser.dataLayer[0], existing);
    assert.deepEqual([...browser.dataLayer[1]], ["set", {
      page_location: new URL(path, site).href,
      page_referrer: "https://www.google.com",
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    }]);
    assert.equal(browser.dataLayer[2][0], "js");
  }
});

test("previews, patient forms and confirmation pages never load Analytics", () => {
  for (const url of [
    "http://127.0.0.1:3000/",
    "https://youreyesinfocus-com.web.app/",
    "https://youreyesinfocus-com--preview.web.app/",
    "/patient-forms/",
    "/referring-physicians/",
    "/share-your-story/",
    "/thank-you/",
    "/thank-you/?submitted=1",
  ]) {
    const { browser, scripts, install } = visit(url);
    install();
    assert.equal(scripts.length, 0, url);
    assert.equal(browser.dataLayer, undefined);
  }
});

test("skip missing canonicals, opt-outs and previously installed tags", () => {
  for (const setup of [
    (b) => { b.document.querySelector = () => null; },
    (b) => { b.navigator.globalPrivacyControl = true; },
    (b) => { b["ga-disable-" + id] = true; },
    (b) => { b.gtag = () => assert.fail("duplicate tag"); },
  ]) {
    const { browser, scripts, install } = visit("/");
    setup(browser);
    install();
    assert.equal(scripts.length, 0);
    assert.equal(browser.dataLayer, undefined);
  }
});
