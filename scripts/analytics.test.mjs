import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { installAnalytics } from "../app/components/google-analytics.mjs";

const site = "https://youreyesinfocus.com/";
const id = "G-L0GGETZXJT";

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
        if (selector.startsWith("script[")) return scripts[0];
        return null;
      },
      createElement: () => ({}),
      head: { appendChild: (script) => scripts.push(script) },
    },
  };
  return { browser, scripts, install: () => installAnalytics(browser, site, id) };
}

test("only the original Google tag is configured in the production export", async () => {
  for (const file of ["index.html", "blog/index.html", "our-office/index.html"]) {
    const html = await readFile(new URL(`../out/${file}`, import.meta.url), "utf8");
    const ids = html.match(/\b(?:G-[A-Z0-9]{10}|AW-\d+|GTM-[A-Z0-9]+)\b/g) ?? [];
    assert.deepEqual(ids, process.env.SITE_ALLOW_INDEXING === "true" ? [id] : []);
  }
});

test("public documents initialize one Google tag without manual page views", () => {
  for (const path of ["/", "/our-office/", "/blog/", "/post/contact-lens-case-hygiene/"]) {
    const { browser, scripts, install } = visit(path + "?extra=private#details");
    const existing = { event: "existing" };
    browser.dataLayer = [existing];
    install();
    install();
    assert.equal(scripts.length, 1);
    assert.equal(scripts[0].src, "https://www.googletagmanager.com/gtm.js?id=" + id);
    assert.equal(scripts[0].referrerPolicy, "no-referrer");
    assert.equal(browser.dataLayer.length, 4);
    assert.equal(browser.dataLayer[0], existing);
    assert.deepEqual([...browser.dataLayer[1]], ["consent", "default", {
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    }]);
    assert.deepEqual([...browser.dataLayer[2]], ["set", {
      ads_data_redaction: true,
      page_location: new URL(path, site).href,
      page_referrer: "https://www.google.com",
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    }]);
    assert.equal(browser.dataLayer[3][0], "js");
  }
});

test("skip previews, patient pages and paths matching both Contact Us conversion rules", () => {
  for (const url of [
    "http://127.0.0.1:3000/",
    "https://youreyesinfocus-com.web.app/",
    "https://youreyesinfocus-com--preview.web.app/",
    "/contact/",
    "/contacts-for-double-vision/",
    "/contact-lenses-for-double-vision/",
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

test("skip data entry pages, protected aliases and existing Google tag scripts", () => {
  for (const block of [
    (selector) => selector.startsWith("form"),
    (selector) => selector.startsWith("script"),
    (selector) => selector === 'link[rel="canonical"]',
  ]) {
    const { browser, scripts, install } = visit("/our-office/");
    const query = browser.document.querySelector;
    browser.document.querySelector = (selector) =>
      block(selector) ? { href: site + "contact/" } : query(selector);
    install();
    assert.equal(scripts.length, 0);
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
