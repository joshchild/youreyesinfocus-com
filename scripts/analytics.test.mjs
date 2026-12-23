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
    history: {
      state: { page: 1 },
      replaceState(state, title, path) {
        assert.equal(state, this.state);
        location.href = new URL(path, location).href;
      },
    },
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
  for (const file of ["index.html", "blog/index.html", "our-office/index.html", "thank-you/index.html"]) {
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

test("only marked redirects enable the page view behind appointment_scheduled", () => {
  for (const [query, referrer, submitted] of [
    ["", "", false],
    ["?utm_medium=cpc", "", false],
    ["?submitted=0", "", false],
    ["?submitted=11", "", false],
    ["?submitted=1&submitted=0", "", false],
    ["#submitted=1", "", false],
    ["?submitted=1", "https://forms.monday.com/path?private", false],
    ["?submitted=1", "", true],
    ["?submitted=1&extra=private#details", "https://forms.monday.com/", true],
  ]) {
    const { browser, scripts, install } = visit("/thank-you/" + query);
    const clean = site + "thank-you/";
    browser.document.referrer = referrer;
    browser.document.head.appendChild = (script) => {
      assert.equal(browser.location.href, clean);
      scripts.push(script);
    };
    install();
    install();
    assert.equal(scripts.length, 1);
    assert.equal(scripts[0].src, "https://www.googletagmanager.com/gtag/js?id=" + id);
    assert.equal(scripts[0].referrerPolicy, "no-referrer");
    const commands = browser.dataLayer.map((item) => [...item]);
    assert.deepEqual(commands.map(([name]) => name),
      submitted ? ["consent", "set", "js", "config"] : ["consent", "set", "js"]);
    assert.equal(commands[0][2].ad_user_data, "denied");
    assert.equal(commands[1][1].page_location, clean);
    assert.equal(commands[1][1].page_referrer, "");
    if (submitted) {
      assert.deepEqual(commands[3], ["config", id, {
        send_page_view: true,
        allow_enhanced_conversions: false,
      }]);
    }
    assert.doesNotMatch(JSON.stringify(commands), /private|submitted|details|generate_lead/);
    const refresh = visit(browser.location.href);
    refresh.browser.document.referrer = "";
    refresh.install();
    assert.equal(refresh.browser.dataLayer.some(([name]) => name === "config"), false);
  }
});

test("confirmation tracking fails closed and respects privacy and preview settings", () => {
  for (const setup of [
    (b) => { b.history.replaceState = () => { throw new Error("blocked"); }; },
    (b) => { b.history.replaceState = () => {}; },
    (b) => { b.navigator.globalPrivacyControl = true; },
    (b) => { b["ga-disable-" + id] = true; },
    (b) => { b.document.querySelector = () => ({ href: site }); },
    (b) => { b.document.querySelector = () => ({ href: site + "thank-you/" }); },
  ]) {
    const { browser, scripts, install } = visit("/thank-you/?submitted=1");
    setup(browser);
    install();
    assert.equal(scripts.length, 0);
    assert.equal(browser.dataLayer, undefined);
  }
  for (const origin of [site, "http://127.0.0.1:3000/", "https://youreyesinfocus-com.web.app/"]) {
    const { browser, scripts } = visit(origin + "thank-you/?submitted=1");
    installAnalytics(browser, site, origin === site ? null : id);
    assert.equal(browser.location.href, origin + "thank-you/");
    assert.equal(scripts.length, 0);
    assert.equal(browser.dataLayer, undefined);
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
